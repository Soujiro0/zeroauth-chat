const express = require('express');
const router = express.Router();
const upload = require('../middlewares/multerUpload');
const { uploadImage, uploadAudio, uploadVideo } = require('../controllers/uploadController');

// Link the middleware and controller functions to specific URL endpoints
router.post('/upload', upload.single('image'), uploadImage);
router.post('/upload-audio', upload.single('audio'), uploadAudio);
router.post('/upload-video', upload.single('video'), uploadVideo);

module.exports = router;