import { ClassicEditor, Essentials, Paragraph, Bold, Italic, Link, List, Heading, BlockQuote, Image, ImageInsert, ImageToolbar, ImageTextAlternative, ImageStyle, ImageResize, MediaEmbed, ImageUpload, GeneralHtmlSupport, ButtonView } from 'ckeditor5';
import { faFileVideo } from '@fortawesome/free-solid-svg-icons/faFileVideo';
import { faLink } from '@fortawesome/free-solid-svg-icons/faLink';
import 'ckeditor5/ckeditor5.css';
import mediaMessages from './content-media-messages.json';
const messages = mediaMessages[document.documentElement.lang] || mediaMessages.vi;

const iconSvg = ({ icon: [width, height, , , path] }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><path fill="currentColor" d="${path}"/></svg>`;

for (const field of document.querySelectorAll('textarea[data-rich-text]')) {
    const form = field.form;
    const message = document.createElement('p');
    message.setAttribute('role', 'alert');
    field.insertAdjacentElement('afterend', message);
    let pendingVideos = 0;
    const endpoint = `/api/admin/content-media/${field.dataset.mediaKind}/${field.dataset.mediaOwner}`;
    const upload = async (file, signal) => {
        const token = form.querySelector('input[name="__RequestVerificationToken"]')?.value;
        if (!token) throw new Error(messages.missingToken);
        const body = new FormData();
        body.append('upload', file);
        body.append('__RequestVerificationToken', token);
        const response = await fetch(endpoint, { method: 'POST', body, signal, credentials: 'same-origin' });
        if (!response.ok) throw new Error(response.status === 413 ? messages.tooLarge : messages.uploadFailed);
        const result = await response.json();
        if (!/^\/media\/content\/[a-f0-9]{32}$/.test(result.url)) throw new Error(messages.invalidResponse);
        return result.url;
    };
    function insertVideo(editor, src) {
        const video = document.createElement('video');
        video.setAttribute('src', src);
        video.setAttribute('controls', 'controls');
        video.setAttribute('preload', 'metadata');
        const view = editor.data.processor.toView(video.outerHTML);
        editor.model.change(writer => {
            const selected = editor.model.document.selection.getSelectedElement();
            if (selected) writer.setSelection(selected, 'after');
            editor.model.insertContent(editor.data.toModel(view));
        });
        editor.editing.view.focus();
    }
    function contentMediaPlugin(editor) {
        editor.ui.componentFactory.add('uploadContentVideo', locale => {
            const button = new ButtonView(locale);
            button.set({ label: messages.uploadVideo, icon: iconSvg(faFileVideo), tooltip: true });
            button.on('execute', () => {
                const input = document.createElement('input');
                input.type = 'file'; input.accept = '.mp4,.webm,video/mp4,video/webm';
                input.addEventListener('change', async () => {
                    const file = input.files?.[0];
                    if (!file) return;
                    if (!/\.(mp4|webm)$/i.test(file.name) || file.size > 100 * 1024 * 1024 || !file.size) {
                        message.textContent = messages.invalidVideo; return;
                    }
                    pendingVideos++; button.isEnabled = false;
                    message.textContent = messages.uploadingVideo;
                    try { insertVideo(editor, await upload(file)); message.textContent = messages.videoUploaded; }
                    catch (error) { message.textContent = error.message || messages.videoFailed; }
                    finally { pendingVideos--; button.isEnabled = true; }
                });
                input.click();
            });
            return button;
        });
        editor.ui.componentFactory.add('insertVideoUrl', locale => {
            const button = new ButtonView(locale);
            button.set({ label: messages.insertVideoUrl, icon: iconSvg(faLink), tooltip: true });
            button.on('execute', () => { videoUrlBox.hidden = false; videoUrl.focus(); });
            return button;
        });
    }
    const videoUrlBox = document.createElement('div');
    videoUrlBox.hidden = true;
    const videoUrl = document.createElement('input');
    videoUrl.type = 'url'; videoUrl.placeholder = 'https://.../video.mp4';
    videoUrl.setAttribute('aria-label', messages.videoUrlLabel);
    const videoUrlButton = document.createElement('button');
    videoUrlButton.type = 'button'; videoUrlButton.textContent = messages.insertVideo;
    videoUrlBox.append(videoUrl, videoUrlButton);
    field.insertAdjacentElement('afterend', videoUrlBox);
    ClassicEditor.create({
        attachTo: field,
        licenseKey: 'GPL',
        plugins: [Essentials, Paragraph, Bold, Italic, Link, List, Heading, BlockQuote, Image, ImageInsert, ImageToolbar, ImageTextAlternative, ImageStyle, ImageResize, MediaEmbed, ImageUpload, GeneralHtmlSupport, contentMediaPlugin],
        toolbar: ['undo', 'redo', '|', 'heading', '|', 'bold', 'italic', 'link', '|', 'bulletedList', 'numberedList', 'blockQuote', '|', 'uploadImage', 'insertImageViaUrl', 'uploadContentVideo', 'insertVideoUrl', 'mediaEmbed'],
        htmlSupport: { allow: [{ name: 'video', attributes: ['src', 'controls', 'preload'] }] },
        image: { toolbar: ['imageTextAlternative', '|', 'imageStyle:alignLeft', 'imageStyle:alignCenter', 'imageStyle:alignRight', '|', 'resizeImage'], resizeUnit: '%', resizeOptions: [{ name: 'resizeImage:original', value: null }, { name: 'resizeImage:25', value: '25' }, { name: 'resizeImage:50', value: '50' }, { name: 'resizeImage:75', value: '75' }] },
        heading: { options: [{ model: 'paragraph', title: 'Đoạn văn', class: 'ck-heading_paragraph' }, { model: 'heading1', view: 'h2', title: 'Tiêu đề', class: 'ck-heading_heading1' }, { model: 'heading2', view: 'h3', title: 'Tiêu đề phụ', class: 'ck-heading_heading2' }] }
    }).then(editor => {
        editor.plugins.get('FileRepository').createUploadAdapter = loader => {
            const controller = new AbortController();
            return {
                upload: async () => {
                    message.textContent = messages.uploadingImage;
                    try {
                        const url = await upload(await loader.file, controller.signal);
                        message.textContent = messages.imageUploaded;
                        return { default: url };
                    } catch (error) {
                        message.textContent = error.message || messages.imageFailed;
                        throw error;
                    }
                },
                abort: () => controller.abort()
            };
        };
        videoUrlButton.addEventListener('click', () => {
            try {
                const url = new URL(videoUrl.value);
                if (url.protocol !== 'https:' || url.username || url.password || !/\.(mp4|webm)$/i.test(url.pathname)) throw new Error();
                insertVideo(editor, url.href); videoUrlBox.hidden = true; videoUrl.value = ''; message.textContent = '';
            } catch { message.textContent = messages.invalidUrl; }
        });
        const sync = () => { field.value = editor.getData(); };
        editor.model.document.on('change:data', sync);
        form.addEventListener('submit', event => {
            sync();
            if (pendingVideos || editor.plugins.get('PendingActions').hasAny) {
                event.preventDefault(); event.stopImmediatePropagation();
                message.textContent = messages.pending;
                return;
            }
            if (field.value.length > field.maxLength) {
                event.preventDefault();
                event.stopImmediatePropagation();
                message.textContent = `Nội dung có định dạng vượt giới hạn ${field.maxLength} ký tự.`;
                editor.editing.view.focus();
            } else message.textContent = '';
        }, true);
    }).catch(() => { message.textContent = 'Không tải được trình soạn thảo; có thể nhập văn bản trực tiếp.'; });
}
