let accessToken: string | undefined;

export async function aiRequest(path: string, request: RequestInit): Promise<Response> {
  const transfer = path.endsWith('/prepare-declaration') || path.endsWith('/parse-gbs') || path.endsWith('/parse-vehicle-registration');
  if (transfer && !window.confirm('Evrak ve metin, analiz için Google Gemini’ye gönderilecek. Devam edilsin mi?')) {
    return Response.json({ error: 'Veri aktarımı iptal edildi.' }, { status: 400 });
  }
  accessToken ||= window.prompt('TarifePro yapay zekâ erişim anahtarı')?.trim();
  if (!accessToken) return Response.json({ error: 'Yapay zekâ erişim anahtarı gerekli.' }, { status: 401 });

  const headers = new Headers(request.headers);
  headers.set('Authorization', 'Bearer ' + accessToken);
  const body = transfer && typeof request.body === 'string'
    ? JSON.stringify({ ...JSON.parse(request.body), allowGeminiTransfer: true })
    : request.body;
  const response = await fetch(path, { ...request, headers, body });
  if (response.status === 401) accessToken = undefined;
  return response;
}
