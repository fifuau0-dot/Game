/**
 * upload.js — Handle file upload para criação de cards
 * CONTRACT.md §7.1
 */

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

/**
 * Cria input file oculto e abre seletor
 * @param {Object} options - { accept?, multiple?, capture? }
 * @returns {Promise<FileList>}
 */
export function abrirSeletorArquivo(options = {}) {
  const {
    accept = ALLOWED_TYPES.join(','),
    multiple = false,
    capture = null // 'user' | 'environment' para câmera direta
  } = options;

  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.multiple = multiple;
    if (capture) input.capture = capture;
    input.style.display = 'none';

    input.onchange = (e) => {
      const files = e.target.files;
      if (files.length === 0) {
        reject(new Error('Nenhum arquivo selecionado'));
      } else {
        resolve(files);
      }
      input.remove();
    };

    input.oncancel = () => {
      reject(new Error('Seleção cancelada'));
      input.remove();
    };

    document.body.appendChild(input);
    input.click();
  });
}

/**
 * Valida arquivo de imagem
 * @param {File} file
 * @returns {{valido: boolean, erro?: string}}
 */
export function validarImagem(file) {
  if (!file) return { valido: false, erro: 'Arquivo não fornecido' };
  if (!ALLOWED_TYPES.includes(file.type)) {
    return { valido: false, erro: `Tipo não permitido: ${file.type}. Use: ${ALLOWED_TYPES.join(', ')}` };
  }
  if (file.size > MAX_SIZE) {
    return { valido: false, erro: `Arquivo muito grande: ${(file.size/1024/1024).toFixed(1)}MB (máx: ${MAX_SIZE/1024/1024}MB)` };
  }
  return { valido: true };
}

/**
 * Converte File para base64 (sem prefixo data:)
 * @param {File} file
 * @returns {Promise<string>}
 */
export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      // Remover prefixo data:image/...;base64,
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Converte File para Blob URL (para preview)
 * @param {File} file
 * @returns {string} blob URL
 */
export function fileToBlobURL(file) {
  return URL.createObjectURL(file);
}

/**
 * Revoga Blob URL (limpeza)
 * @param {string} url
 */
export function revogarBlobURL(url) {
  URL.revokeObjectURL(url);
}

/**
 * Redimensiona imagem (canvas) para max dimensions
 * @param {File|string} input - File ou base64/dataURL
 * @param {Object} options - { maxWidth, maxHeight, quality, type }
 * @returns {Promise<string>} base64 redimensionado
 */
export async function redimensionarImagem(input, options = {}) {
  const { maxWidth = 1280, maxHeight = 720, quality = 0.8, type = 'image/jpeg' } = options;

  let img;
  if (input instanceof File) {
    const url = fileToBlobURL(input);
    img = await loadImage(url);
    revogarBlobURL(url);
  } else if (typeof input === 'string') {
    // base64 ou dataURL
    const dataURL = input.startsWith('data:') ? input : `data:image/jpeg;base64,${input}`;
    img = await loadImage(dataURL);
  } else {
    throw new Error('Input deve ser File ou base64/dataURL');
  }

  // Calcular novas dimensões mantendo aspect ratio
  let { width, height } = img;
  if (width > maxWidth || height > maxHeight) {
    const ratio = Math.min(maxWidth / width, maxHeight / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, width, height);

  return canvas.toDataURL(type, quality).split(',')[1];
}

/**
 * Carrega imagem e retorna HTMLImageElement
 * @param {string} src
 * @returns {Promise<HTMLImageElement>}
 */
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * Processa múltiplos arquivos para deck (até 11)
 * @param {FileList} files
 * @returns {Promise<File[]>} Array de arquivos válidos (máx 11)
 */
export async function processarArquivosParaDeck(files) {
  const validos = [];

  for (const file of files) {
    if (validos.length >= 11) break;

    const validacao = validarImagem(file);
    if (validacao.valido) {
      validos.push(file);
    } else {
      console.warn(`Arquivo ignorado: ${validacao.erro}`);
    }
  }

  return validos;
}