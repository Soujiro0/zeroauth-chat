const request = require('supertest');
const { createServer } = require('http');
const { Server } = require('socket.io');
const Client = require('socket.io-client');
const express = require('express');
const socketManager = require('../../sockets/socketManager');
const { connectedUsers, socketToUuid } = require('../../sockets/userState');
const db = require('../../config/db');

describe('Integration Test: Express API & Socket.io Real-Time Sessions', () => {
    let app, http, io, clientSocket, serverSocketAddress;

    beforeAll((done) => {
        app = express();
        http = createServer(app);
        io = new Server(http);

        app.get('/health', (req, res) => res.status(200).json({ status: 'ok', service: 'zeroauth-chat' }));

        socketManager(io);

        http.listen(0, () => {
            const port = http.address().port;
            serverSocketAddress = `http://localhost:${port}`;
            done();
        });
    });

    afterAll((done) => {
        if (clientSocket && clientSocket.connected) {
            clientSocket.disconnect();
        }
        if (io) {
            io.close();
        }
        const closeDb = () => {
            if (db && db.end) {
                db.end(() => done());
            } else {
                done();
            }
        };
        if (http && http.listening) {
            http.close(closeDb);
        } else {
            closeDb();
        }
    });

    beforeEach(() => {
        connectedUsers.clear();
        socketToUuid.clear();
    });

    test('HTTP GET /health should respond with status 200 and service name', async () => {
        const response = await request(app).get('/health');
        expect(response.status).toBe(200);
        expect(response.body).toEqual({ status: 'ok', service: 'zeroauth-chat' });
    });

    test('Socket.io register_session should register user session and emit session_registered and online_users', (done) => {
        clientSocket = new Client(serverSocketAddress, {
            transports: ['websocket', 'polling'],
            forceNew: true
        });

        clientSocket.on('connect', () => {
            clientSocket.emit('register_session', {
                uuid: 'integration-uuid-9999',
                username: 'TestIntegrationUser',
                avatarColor: '#10B981'
            });
        });

        clientSocket.on('session_registered', (data) => {
            try {
                expect(data.uuid).toBe('integration-uuid-9999');
                expect(data.username).toBe('TestIntegrationUser');
                expect(data.tag).toBe('#9999');
                expect(data.avatarColor).toBe('#10B981');
                expect(connectedUsers.has('integration-uuid-9999')).toBe(true);
                clientSocket.disconnect();
                done();
            } catch (err) {
                done(err);
            }
        });
    });

    test('Socket.io join_room should subscribe user to room and emit room_users', (done) => {
        clientSocket = new Client(serverSocketAddress, {
            transports: ['websocket', 'polling'],
            forceNew: true
        });

        clientSocket.on('connect', () => {
            clientSocket.emit('join_room', {
                uuid: 'room-uuid-8888',
                username: 'RoomTester',
                roomId: 'integration-channel',
                avatarColor: '#8B5CF6'
            });
        });

        clientSocket.on('room_users', (users) => {
            try {
                expect(Array.isArray(users)).toBe(true);
                const tester = users.find(u => u.uuid === 'room-uuid-8888');
                expect(tester).toBeDefined();
                expect(tester.username).toBe('RoomTester');
                clientSocket.disconnect();
                done();
            } catch (err) {
                done(err);
            }
        });
    });
});
