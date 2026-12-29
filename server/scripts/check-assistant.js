const config = require('../utils/MyConstants');
const { model, configured } = require('../utils/showroomAssistant');
async function check() {
  if (!configured()) {
    console.log('Chưa có OPENAI_API_KEY. Trợ lý đang tra cứu nội bộ.');
    return;
  }
  const response = await fetch('https://api.openai.com/v1/models/' + model, {
    headers: { Authorization: 'Bearer ' + config.assistantKey() },
    signal: AbortSignal.timeout(12000),
    redirect: 'error',
  });
  if (response.ok && (await response.json()).id === model)
    console.log('Có quyền xem model ' + model + '. Hãy thử một câu hỏi trên website.');
  else {
    console.error('Không xác nhận được quyền truy cập ' + model + ' (HTTP ' + response.status + ').');
    process.exitCode = 1;
  }
}
check().catch(() => {
  console.error('Chưa kết nối được với OpenAI.');
  process.exitCode = 1;
});
