const multer = require('multer');

// We use memoryStorage so sharp and ffmpeg can process the buffer BEFORE it hits the disk
const storage = multer.memoryStorage();
const upload = multer({
    storage: storage,
    limits: { fileSize: 100 * 1024 * 1024 } // 100MB max
});

module.exports = upload;