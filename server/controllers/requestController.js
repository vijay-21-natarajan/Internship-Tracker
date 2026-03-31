const supabase = require('../config/db');

const escapeHtml = (value = '') =>
    String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

const escapePdfText = (value = '') =>
    String(value)
        .replace(/\\/g, '\\\\')
        .replace(/\(/g, '\\(')
        .replace(/\)/g, '\\)');

const splitLine = (text, maxLen = 95) => {
    const source = String(text || '');
    if (source.length <= maxLen) return [source];
    const words = source.split(' ');
    const lines = [];
    let current = '';
    words.forEach((word) => {
        const candidate = current ? `${current} ${word}` : word;
        if (candidate.length > maxLen) {
            if (current) lines.push(current);
            current = word;
        } else {
            current = candidate;
        }
    });
    if (current) lines.push(current);
    return lines.length ? lines : [''];
};

const buildSimplePdf = (lines = []) => {
    const pageLines = [];
    lines.forEach((line) => pageLines.push(...splitLine(line)));

    let y = 790;
    let stream = 'BT\n/F1 11 Tf\n';
    pageLines.forEach((line) => {
        if (y < 55) return;
        stream += `1 0 0 1 50 ${y} Tm (${escapePdfText(line)}) Tj\n`;
        y -= 16;
    });
    stream += 'ET';

    const objects = [
        '<< /Type /Catalog /Pages 2 0 R >>',
        '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
        '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
        '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
        `<< /Length ${Buffer.byteLength(stream, 'utf8')} >>\nstream\n${stream}\nendstream`
    ];

    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    objects.forEach((obj, index) => {
        offsets.push(Buffer.byteLength(pdf, 'utf8'));
        pdf += `${index + 1} 0 obj\n${obj}\nendobj\n`;
    });

    const xrefOffset = Buffer.byteLength(pdf, 'utf8');
    pdf += `xref\n0 ${objects.length + 1}\n`;
    pdf += '0000000000 65535 f \n';
    for (let i = 1; i < offsets.length; i += 1) {
        pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
    return Buffer.from(pdf, 'utf8');
};

const calculateInclusiveDays = (startDate, endDate) => {
    if (!startDate || !endDate) return null;
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return null;
    const diff = end.getTime() - start.getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24)) + 1;
};

// @desc    Create a new document request
// @route   POST /api/requests
// @access  Private (Student Only)
exports.createRequest = async (req, res) => {
    try {
        const { internship_id, request_type_id, payload_json, student_note } = req.body;
        const userId = req.user.id; // From auth middleware

        if (!request_type_id || typeof payload_json !== 'object' || Array.isArray(payload_json) || payload_json === null) {
            return res.status(400).json({ success: false, error: 'Request Type and valid payload_json object are required' });
        }

        // 1. Get request type first (needed for OD/Bonafide rules)
        const { data: requestType, error: typeError } = await supabase
            .from('request_types')
            .select('id, code, name')
            .eq('id', request_type_id)
            .single();

        if (typeError || !requestType) {
            return res.status(400).json({ success: false, error: 'Invalid request type selected' });
        }

        let internship = null;
        if (internship_id) {
            const { data: internshipData, error: intError } = await supabase
                .from('internships')
                .select('id, expected_start_date, expected_end_date')
                .eq('id', internship_id)
                .eq('student_user_id', userId)
                .single();

            if (intError || !internshipData) {
                return res.status(403).json({ success: false, error: 'Unauthorized to create request for this internship' });
            }
            internship = internshipData;
        }

        // OD is still internship-bound; no_of_days comes from internship dates.
        if (requestType.code === 'OD' && !internship) {
            return res.status(400).json({ success: false, error: 'Internship is required for OD requests' });
        }

        const normalizedPayload = { ...payload_json };
        if (requestType.code === 'OD') {
            const noOfDays = calculateInclusiveDays(internship.expected_start_date, internship.expected_end_date);
            if (!noOfDays) {
                return res.status(400).json({ success: false, error: 'Unable to calculate OD days from internship dates' });
            }
            normalizedPayload.no_of_days = noOfDays;
            delete normalizedPayload.reason;
            delete normalizedPayload.purpose;
        }

        // 2. Insert main request
        const { data: newRequest, error: reqError } = await supabase
            .from('document_requests')
            .insert([{
                internship_id: internship ? internship.id : null,
                student_user_id: userId,
                request_type_id,
                status: 'PENDING',
                student_note
            }])
            .select()
            .single();

        if (reqError) {
            return res.status(400).json({ success: false, error: reqError.message });
        }

        // 3. Insert initial submission payload
        const { error: subError } = await supabase
            .from('request_submissions')
            .insert([{
                request_id: newRequest.id,
                payload_json: normalizedPayload,
                is_latest: true
            }]);

        if (subError) {
            // Rollback request if submission fails
            await supabase.from('document_requests').delete().eq('id', newRequest.id);
            return res.status(400).json({ success: false, error: 'Failed to save request payload' });
        }

        // Log Activity
        await supabase.from('activity_logs').insert([{
            actor_user_id: userId, action: 'CREATED_REQUEST', entity_type: 'request', entity_id: newRequest.id
        }]);

        res.status(201).json({ success: true, data: newRequest });

    } catch (error) {
        console.error('Create Request Error:', error);
        res.status(500).json({ success: false, error: 'Server Error' });
    }
};

// @desc    Update a request payload (Only when ON_HOLD)
// @route   PUT /api/requests/:id/resubmit
// @access  Private (Student Only)
exports.resubmitRequest = async (req, res) => {
    try {
        const { id } = req.params;
        const { payload_json, student_note } = req.body;
        const userId = req.user.id;

        if (!payload_json) {
            return res.status(400).json({ success: false, error: 'Payload json is required' });
        }

        // 1. Fetch Request to Ensure it belongs to student AND is ON_HOLD
        const { data: request, error: fetchError } = await supabase
            .from('document_requests')
            .select('id, status, student_user_id')
            .eq('id', id)
            .single();

        if (fetchError || !request) {
            return res.status(404).json({ success: false, error: 'Request not found' });
        }

        if (request.student_user_id !== userId) {
            return res.status(403).json({ success: false, error: 'Not authorized to edit this request' });
        }

        if (request.status !== 'ON_HOLD') {
            return res.status(400).json({ success: false, error: 'You can only edit requests that are ON_HOLD' });
        }

        // 2. Mark previous submissions as NOT latest
        await supabase
            .from('request_submissions')
            .update({ is_latest: false })
            .eq('request_id', id);

        // 3. Insert new submission
        const { error: subError } = await supabase
            .from('request_submissions')
            .insert([{
                request_id: id,
                payload_json,
                is_latest: true
            }]);

        if (subError) {
            return res.status(400).json({ success: false, error: subError.message });
        }

        // 4. Update the main request back to PENDING and append new note
        const updateData = {
            status: 'PENDING',
            updated_at: new Date()
        };
        if (student_note) updateData.student_note = student_note;

        const { data: updatedReq, error: upError } = await supabase
            .from('document_requests')
            .update(updateData)
            .eq('id', id)
            .select()
            .single();

        // 5. Track Status History Change
        await supabase.from('request_status_history').insert([{
            request_id: id,
            from_status: 'ON_HOLD',
            to_status: 'PENDING',
            comment: 'Student resubmitted document',
            changed_by: userId
        }]);

        res.status(200).json({ success: true, data: updatedReq });

    } catch (error) {
        console.error('Resubmit Request Error:', error);
        res.status(500).json({ success: false, error: 'Server Error' });
    }
};

// @desc    Get all details of a specific request including its submission history
// @route   GET /api/requests/:id
// @access  Private (Student + Incharge)
exports.getRequestDetails = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const role = req.user.role;

        const { data: request, error } = await supabase
            .from('document_requests')
            .select(`
                *,
                request_types (name, code),
                internships (company_name, role_title),
                student_profiles (full_name, reg_no, dept, year),
                request_submissions (id, payload_json, submitted_at, is_latest),
                request_status_history (from_status, to_status, comment, changed_at, users(role))
           `)
            .eq('id', id)
            .single();

        if (error || !request) {
            return res.status(404).json({ success: false, error: 'Request not found' });
        }

        // Security check for students
        if (role === 'STUDENT' && request.student_user_id !== userId) {
            return res.status(403).json({ success: false, error: 'Not authorized to view this request' });
        }

        // In-charge users can use this for direct student communication (mailto flow in UI).
        if (role === 'INCHARGE' && request.student_user_id) {
            const { data: studentUser } = await supabase
                .from('users')
                .select('email')
                .eq('id', request.student_user_id)
                .maybeSingle();

            request.student_email = studentUser?.email || null;
        }

        // Order submissions and history for easier frontend consumption
        request.request_submissions.sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at));
        request.request_status_history.sort((a, b) => new Date(b.changed_at) - new Date(a.changed_at));

        res.status(200).json({ success: true, data: request });

    } catch (err) {
        console.error('Get Request Details Error:', err);
        res.status(500).json({ success: false, error: 'Server Error' });
    }
}

// @desc    Get all available request types mapping (For form rendering)
// @route   GET /api/requests/types/all
// @access  Private 
exports.getRequestTypes = async (req, res) => {
    const { data, error } = await supabase.from('request_types').select('*').eq('is_active', true);
    if (error) return res.status(400).json({ success: false, error: error.message });
    res.status(200).json({ success: true, data });
}

// @desc    Get all document requests for the logged-in student
// @route   GET /api/requests/my
// @access  Private (Student Only)
exports.getMyRequests = async (req, res) => {
    try {
        const userId = req.user.id;

        const { data, error } = await supabase
            .from('document_requests')
            .select(`
                id, status, student_note, incharge_comment, created_at, updated_at,
                request_types (id, name, code),
                internships (id, company_name, role_title)
            `)
            .eq('student_user_id', userId)
            .order('created_at', { ascending: false });

        if (error) {
            return res.status(400).json({ success: false, error: error.message });
        }

        res.status(200).json({ success: true, data });
    } catch (err) {
        console.error('Get My Requests Error:', err);
        res.status(500).json({ success: false, error: 'Server Error' });
    }
};

// @desc    Download approved request document (dummy signed format for now)
// @route   GET /api/requests/:id/download
// @access  Private (Student + Incharge)
exports.downloadApprovedRequestDocument = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const role = req.user.role;

        const { data: request, error } = await supabase
            .from('document_requests')
            .select(`
                id, status, student_user_id, created_at, incharge_comment,
                request_types (name, code),
                internships (company_name, role_title, expected_start_date, expected_end_date, mode),
                student_profiles (full_name, reg_no, dept, year),
                request_submissions (payload_json, submitted_at, is_latest)
            `)
            .eq('id', id)
            .single();

        if (error || !request) {
            return res.status(404).json({ success: false, error: 'Request not found' });
        }

        if (role === 'STUDENT' && request.student_user_id !== userId) {
            return res.status(403).json({ success: false, error: 'Not authorized to download this document' });
        }

        if (request.status !== 'APPROVED') {
            return res.status(400).json({ success: false, error: 'Document is available only after approval' });
        }

        const latestSubmission =
            request.request_submissions?.find((s) => s.is_latest) ||
            request.request_submissions?.sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at))[0];

        const issueDate = new Date().toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });

        const pdfLines = [
            `${request.request_types?.name || 'Approved Request'} - e Bonafide`,
            `Request ID: ${request.id}`,
            `Issued Date: ${issueDate}`,
            '',
            `Student: ${request.student_profiles?.full_name || '-'}`,
            `Reg No: ${request.student_profiles?.reg_no || '-'}`,
            `Department: ${request.student_profiles?.dept || '-'}${request.student_profiles?.year ? ` (Year ${request.student_profiles.year})` : ''}`,
            `Company: ${request.internships?.company_name || '-'}`,
            `Role: ${request.internships?.role_title || '-'}`,
            `Mode: ${request.internships?.mode || '-'}`,
            `Duration: ${request.internships?.expected_start_date || '-'} to ${request.internships?.expected_end_date || '-'}`,
            '',
            'Submitted Details:'
        ];

        Object.entries(latestSubmission?.payload_json || {}).forEach(([key, value]) => {
            pdfLines.push(`- ${key.replace(/_/g, ' ')}: ${String(value)}`);
        });

        if (request.incharge_comment) {
            pdfLines.push('', `In-charge Comment: ${request.incharge_comment}`);
        }

        pdfLines.push(
            '',
            '----------------------------------------',
            'Authorized Signature (Dummy)',
            'Digitally Approved by Internship In-charge'
        );

        const pdfBuffer = buildSimplePdf(pdfLines);

        const code = (request.request_types?.code || 'REQUEST').toLowerCase();
        const fileName = `${code}_${request.id.slice(0, 8)}.pdf`;

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
        res.setHeader('Cache-Control', 'no-store');
        return res.status(200).send(pdfBuffer);
    } catch (err) {
        console.error('Download Approved Request Document Error:', err);
        return res.status(500).json({ success: false, error: 'Server Error' });
    }
};
