import type { APIRequestContext } from '@playwright/test';

export async function createInternshipViaApi(
  request: APIRequestContext,
  apiBase: string,
  token: string,
  unique: string
) {
  const payload = {
    company_name: `E2E Company ${unique}`,
    role_title: `E2E Role ${unique}`,
    expected_start_date: '2026-04-01',
    expected_end_date: '2026-04-10',
    mode: 'ONSITE',
    internship_type: 'CDC Intern',
    supporting_documents: [
      { name: 'Offer Letter', url: `https://example.com/${unique}_offer_letter.pdf` }
    ]
  };

  const res = await request.post(`${apiBase}/api/internships`, {
    headers: { Authorization: `Bearer ${token}` },
    data: payload
  });
  const json = await res.json();
  if (!res.ok() || !json?.success) {
    throw new Error(`Create internship failed: ${json?.error || res.status()}`);
  }
  return json.data as { id: string; company_name: string; role_title: string };
}

export async function createBonafideRequestViaApi(
  request: APIRequestContext,
  apiBase: string,
  token: string,
  requestTypeId: string,
  internshipId?: string
) {
  const res = await request.post(`${apiBase}/api/requests`, {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      internship_id: internshipId || null,
      request_type_id: requestTypeId,
      payload_json: {},
      student_note: 'E2E auto request'
    }
  });
  const json = await res.json();
  if (!res.ok() || !json?.success) {
    throw new Error(`Create request failed: ${json?.error || res.status()}`);
  }
  return json.data as { id: string };
}

export async function getRequestTypes(request: APIRequestContext, apiBase: string, token: string) {
  const res = await request.get(`${apiBase}/api/requests/types/all`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const json = await res.json();
  if (!res.ok() || !json?.success) {
    throw new Error(`Fetch request types failed: ${json?.error || res.status()}`);
  }
  return json.data as Array<{ id: string; code: string; name: string }>;
}
