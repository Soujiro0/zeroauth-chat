const sharp = require('sharp');
const ffmpeg = require('fluent-ffmpeg');
const { PassThrough } = require('stream');
const path = require('path');
const fs = require('fs');

const imagesDir = path.join(__dirname, '..', 'uploads', 'images');
const audioDir = path.join(__dirname, '..', 'uploads', 'audio');
fs.mkdirSync(imagesDir, { recursive: true });
fs.mkdirSync(audioDir, { recursive: true });

const uploadImage = async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No image uploaded' });

    try {
        const filename = `${Date.now()}.webp`;
        const filepath = path.join(imagesDir, filename);

        // Compress and resize image using Sharp
        await sharp(req.file.buffer)
            .resize(1920, null, { withoutEnlargement: true })
            .webp({ quality: 80 })
            .toFile(filepath);

        res.json({ url: `/uploads/images/${filename}` });
    } catch (error) {
        console.error('Error processing image:', error);
        res.status(500).json({ error: 'Failed to process image' });
    }
};

const uploadAudio = (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No audio uploaded' });

    try {
        const filename = `${Date.now()}.mp3`;
        const filepath = path.join(audioDir, filename);

        // Convert Node Buffer to a Readable Stream for FFmpeg
        const bufferStream = new PassThrough();
        bufferStream.end(req.file.buffer);

        // Process audio stream into highly compatible mp3
        ffmpeg(bufferStream)
            .format('mp3')
            .on('end', () => res.json({ url: `/uploads/audio/${filename}` }))
            .on('error', (err) => {
                console.error('Error processing audio with ffmpeg:', err);
                res.status(500).json({ error: 'Failed to process audio' });
            })
            .save(filepath);
    } catch (error) {
        console.error('Error handling audio:', error);
        res.status(500).json({ error: 'Failed to handle audio' });
    }
};

const videosDir = path.join(__dirname, '..', 'uploads', 'videos');
fs.mkdirSync(videosDir, { recursive: true });

const uploadVideo = (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No video uploaded' });

    const timestamp = Date.now();
    const tempPath = path.join(videosDir, `${timestamp}_temp`);
    const outputPath = path.join(videosDir, `${timestamp}.mp4`);
    
    // Write buffer to temp file (FFmpeg needs seekable input for video)
    fs.writeFileSync(tempPath, req.file.buffer);
    
    // Step 1: Compress video
    ffmpeg(tempPath)
        .videoCodec('libx264')
        .audioCodec('aac')
        .size('?x720')
        .outputOptions(['-crf 28', '-preset fast', '-movflags +faststart'])
        .output(outputPath)
        .on('end', () => {
            // Step 2: Extract thumbnail
            ffmpeg(outputPath).screenshots({
                count: 1, 
                timemarks: ['0'], 
                filename: `${timestamp}_thumb.webp`,
                folder: videosDir, 
                size: '?x720'
            }).on('end', () => {
                fs.unlinkSync(tempPath);
                res.json({
                    url: `/uploads/videos/${timestamp}.mp4`,
                    thumbnail: `/uploads/videos/${timestamp}_thumb.webp`
                });
            }).on('error', (err) => {
                console.error('Error extracting thumbnail:', err);
                fs.unlinkSync(tempPath);
                res.status(500).json({ error: 'Failed to process video thumbnail' });
            });
        })
        .on('error', (err) => { 
            console.error('Error compressing video:', err);
            fs.unlinkSync(tempPath); 
            res.status(500).json({ error: 'Failed to compress video' });
        })
        .run();
};

module.exports = { uploadImage, uploadAudio, uploadVideo };