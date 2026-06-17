export const uploadFile = (file, type = 'image', onProgress = null) => {
    return new Promise((resolve, reject) => {
        const formData = new FormData();
        const endpoint = type === 'audio' ? '/upload-audio' : type === 'video' ? '/upload-video' : '/upload';
        
        formData.append(type, file);

        const xhr = new XMLHttpRequest();
        
        if (onProgress && xhr.upload) {
            xhr.upload.onprogress = (e) => {
                if (e.lengthComputable) {
                    const percentComplete = Math.round((e.loaded / e.total) * 100);
                    onProgress(percentComplete);
                }
            };
        }

        xhr.open('POST', endpoint, true);

        xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
                try {
                    const response = JSON.parse(xhr.responseText);
                    resolve(response);
                } catch (e) {
                    reject(new Error('Failed to parse response'));
                }
            } else {
                reject(new Error(`Failed to upload ${type}: ${xhr.statusText}`));
            }
        };

        xhr.onerror = () => {
            reject(new Error(`Network error occurred during upload`));
        };

        xhr.send(formData);
    });
};