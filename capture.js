/**
 * capture.js — API de câmera para captura de fotos
 * CONTRACT.md §7.1
 */

let stream = null;
let videoEl = null;

/**
 * Inicia câmera e anexa a elemento video
 * @param {HTMLVideoElement} video - Elemento video existente ou null para criar
 * @param {Object} constraints - Constraints do getUserMedia
 * @returns {Promise<HTMLVideoElement>}
 */
export async function iniciarCamera(video = null, constraints = {
  video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
  audio: false
}) {
  try {
    stream = await navigator.mediaDevices.getUserMedia(constraints);

    if (!video) {
      video = document.createElement('video');
      video.style.display = 'none';
      document.body.appendChild(video);
    }

    videoEl = video;
    videoEl.srcObject = stream;
    videoEl.play();

    // Aguardar video ready
    await new Promise(resolve => {
      videoEl.onloadeddata = resolve;
    });

    return videoEl;
  } catch (err) {
    throw new Error(`Erro ao acessar câmera: ${err.message}`);
  }
}

/**
 * Para câmera e limpa recursos
 */
export function pararCamera() {
  if (stream) {
    stream.getTracks().forEach(track => track.stop());
    stream = null;
  }
  if (videoEl && videoEl.parentNode) {
    videoEl.parentNode.removeChild(videoEl);
    videoEl = null;
  }
}

/**
 * Captura frame atual como base64 JPEG
 * @param {number} quality - 0-1
 * @returns {Promise<string>} base64 sem prefixo data:
 */
export async function capturarFrame(quality = 0.8) {
  if (!videoEl) throw new Error('Câmera não iniciada');

  const canvas = document.createElement('canvas');
  canvas.width = videoEl.videoWidth;
  canvas.height = videoEl.videoHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(videoEl, 0, 0);

  return canvas.toDataURL('image/jpeg', quality).split(',')[1];
}

/**
 * Captura frame e retorna Blob
 * @param {string} type - MIME type
 * @param {number} quality
 * @returns {Promise<Blob>}
 */
export async function capturarFrameBlob(type = 'image/jpeg', quality = 0.8) {
  if (!videoEl) throw new Error('Câmera não iniciada');

  const canvas = document.createElement('canvas');
  canvas.width = videoEl.videoWidth;
  canvas.height = videoEl.videoHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(videoEl, 0, 0);

  return new Promise(resolve => {
    canvas.toBlob(resolve, type, quality);
  });
}

/**
 * Verifica se câmera está ativa
 * @returns {boolean}
 */
export function cameraAtiva() {
  return stream !== null && videoEl !== null;
}

/**
 * Lista dispositivos de vídeo disponíveis
 * @returns {Promise<MediaDeviceInfo[]>}
 */
export async function listarCameras() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices.filter(d => d.kind === 'videoinput');
}

/**
 * Troca câmera (facingMode)
 * @param {'user'|'environment'} facingMode
 * @returns {Promise<HTMLVideoElement>}
 */
export async function trocarCamera(facingMode) {
  pararCamera();
  return iniciarCamera(null, {
    video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
    audio: false
  });
}