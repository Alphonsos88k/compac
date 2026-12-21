// Stand-in for the AI provider. Records every request, so "nothing was sent" can be checked for real.
import http from 'node:http';

export function startFakeAi(port) {
    const requests = [];
    const server = http.createServer((req, res) => {
        let body = '';
        req.on('data', (chunk) => (body += chunk));
        req.on('end', () => {
            if (req.method === 'GET') {
                res.setHeader('content-type', 'application/json');
                return res.end(JSON.stringify({ object: 'list', data: [{ id: 'fake-model', object: 'model' }] }));
            }
            const payload = JSON.parse(body);
            requests.push({ at: Date.now(), messages: payload.messages, stream: !!payload.stream });
            const reply = `Fake reply ${requests.length}.`;
            if (payload.stream) {
                res.setHeader('content-type', 'text/event-stream');
                res.write(`data: ${JSON.stringify({ choices: [{ index: 0, delta: { content: reply } }] })}\n\n`);
                return res.end('data: [DONE]\n\n');
            }
            res.setHeader('content-type', 'application/json');
            res.end(JSON.stringify({ choices: [{ index: 0, message: { role: 'assistant', content: reply }, finish_reason: 'stop' }] }));
        });
    });
    return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve({ requests, close: () => server.close() })));
}
