const EMAIL_API_URL = 'https://api.resend.com/emails';

const normalizeStatusLabel = (status) => {
    if (status === 'ON_HOLD') return 'On Hold';
    if (status === 'REJECTED') return 'Rejected';
    if (status === 'APPROVED') return 'Approved';
    return status || 'Updated';
};

const getStudentPortalLink = () => {
    const base = process.env.CLIENT_APP_URL || process.env.FRONTEND_URL || 'http://localhost:5173';
    const trimmed = String(base).replace(/\/$/, '');
    return `${trimmed}/bonafide-student`;
};

const isMailConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);

const buildStudentRequestEmail = ({ studentName, requestId, requestTypeName, status, comment }) => {
    const shortId = String(requestId || '').slice(0, 8) || 'request';
    const typeName = requestTypeName || 'Document Request';
    const statusLabel = normalizeStatusLabel(status);
    const safeStudent = studentName || 'Student';
    const safeComment = String(comment || '').trim() || 'Please review your request and update the details if required.';
    const portalLink = getStudentPortalLink();

    return {
        subject: `${typeName} update - ${statusLabel} (#${shortId})`,
        text: [
            `Hi ${safeStudent},`,
            '',
            `Your ${typeName} request (#${shortId}) has been marked as ${statusLabel}.`,
            '',
            'In-charge comment:',
            safeComment,
            '',
            `Please review your request in the portal: ${portalLink}`,
            '',
            'Regards,',
            'Internship In-charge'
        ].join('\n'),
        html: `
            <div style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.6;">
                <p>Hi ${safeStudent},</p>
                <p>Your <strong>${typeName}</strong> request (<strong>#${shortId}</strong>) has been marked as <strong>${statusLabel}</strong>.</p>
                <p><strong>In-charge comment:</strong></p>
                <blockquote style="margin: 0; padding: 10px 14px; background: #f3f4f6; border-left: 4px solid #0f766e;">
                    ${safeComment}
                </blockquote>
                <p style="margin-top: 16px;">
                    Please review your request in the portal:
                    <a href="${portalLink}">${portalLink}</a>
                </p>
                <p>Regards,<br/>Internship In-charge</p>
            </div>
        `
    };
};

const sendStudentRequestCommentEmail = async ({
    toEmail,
    studentName,
    requestId,
    requestTypeName,
    status,
    comment
}) => {
    if (!['ON_HOLD', 'REJECTED'].includes(status)) {
        return { sent: false, skipped: true, reason: 'status_not_eligible' };
    }

    if (!toEmail) {
        return { sent: false, skipped: true, reason: 'missing_recipient' };
    }

    if (!isMailConfigured()) {
        return { sent: false, skipped: true, reason: 'mail_not_configured' };
    }

    if (typeof fetch !== 'function') {
        return { sent: false, skipped: true, reason: 'fetch_unavailable' };
    }

    const content = buildStudentRequestEmail({
        studentName,
        requestId,
        requestTypeName,
        status,
        comment
    });

    try {
        const response = await fetch(EMAIL_API_URL, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                from: process.env.MAIL_FROM,
                to: [toEmail],
                subject: content.subject,
                text: content.text,
                html: content.html
            })
        });

        if (!response.ok) {
            const responseBody = await response.text();
            return {
                sent: false,
                skipped: false,
                reason: 'provider_error',
                error: `Resend API failed (${response.status}): ${responseBody}`
            };
        }

        return { sent: true, skipped: false };
    } catch (error) {
        return {
            sent: false,
            skipped: false,
            reason: 'network_or_runtime_error',
            error: error.message || 'Unknown email error'
        };
    }
};

module.exports = {
    sendStudentRequestCommentEmail
};