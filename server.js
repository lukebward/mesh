const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');

const dev = process.env.NODE_ENV !== 'production';
const hostname = process.env.HOSTNAME || 'localhost';
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
    const server = createServer(async (req, res) => {
        try {
            const parsedUrl = parse(req.url, true);
            await handle(req, res, parsedUrl);
        } catch (err) {
            console.error('Error occurred handling', req.url, err);
            res.statusCode = 500;
            res.end('Internal server error');
        }
    });

    server.listen(port, (err) => {
        if (err) throw err;
        console.log(`
╔═══════════════════════════════════════════════════════╗
║                                                       ║
║   🔗 Mesh Server                                      ║
║                                                       ║
║   Local:    http://${hostname}:${port.toString().padEnd(28)}║
║   Mode:     ${(dev ? 'Development' : 'Production').padEnd(41)}║
║                                                       ║
║   Note: Y-WebSocket server runs separately on :1234   ║
║                                                       ║
╚═══════════════════════════════════════════════════════╝
`);
    });
});
