import express from 'express';
import dotenv from 'dotenv';
import handler from './api/potens/chat.js';

dotenv.config();
const app = express();
const PORT = process.env.PORT || 3001;
app.use(express.json({limit: '256kb'}));
app.all('/api/potens/chat', handler);
app.all('/api/chat', handler);
app.listen(PORT, '127.0.0.1', () => console.log('LifeFit backend listening on port ' + PORT));
