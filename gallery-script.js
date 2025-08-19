// 전역 변수
let selectedFiles = [];
let currentFilter = 'all';

// DOM 로드 완료 시 실행
document.addEventListener('DOMContentLoaded', () => {
    initializeGallery();
    loadGalleryContent();
    setupFilterButtons();
    setupUploadHandlers();
});

// 갤러리 초기화
function initializeGallery() {
    // 실시간 업데이트 리스너 설정
    setupRealtimeListeners();
}

// 필터 버튼 설정
function setupFilterButtons() {
    const filterButtons = document.querySelectorAll('.btn-filter');
    
    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            filterButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            
            currentFilter = button.dataset.filter;
            applyFilter();
        });
    });
}

// 필터 적용
function applyFilter() {
    const photoGallery = document.getElementById('photoGallery');
    const messageBoard = document.getElementById('messageBoard');
    
    switch(currentFilter) {
        case 'photos':
            photoGallery.style.display = 'block';
            messageBoard.style.display = 'none';
            break;
        case 'messages':
            photoGallery.style.display = 'none';
            messageBoard.style.display = 'block';
            break;
        default:
            photoGallery.style.display = 'block';
            messageBoard.style.display = 'block';
    }
}

// 갤러리 콘텐츠 로드
async function loadGalleryContent() {
    showLoading(true);
    
    try {
        await Promise.all([
            loadPhotos(),
            loadMessages()
        ]);
    } catch (error) {
        console.error('갤러리 로드 실패:', error);
    } finally {
        showLoading(false);
    }
}

// 사진 로드
async function loadPhotos() {
    try {
        const snapshot = await photosCollection
            .orderBy('timestamp', 'desc')
            .get();
        
        const photoGrid = document.getElementById('photoGrid');
        photoGrid.innerHTML = '';
        
        snapshot.forEach(doc => {
            const data = doc.data();
            const photoItem = createPhotoItem(doc.id, data);
            photoGrid.appendChild(photoItem);
        });
    } catch (error) {
        console.error('사진 로드 실패:', error);
    }
}

// 사진 아이템 생성
function createPhotoItem(id, data) {
    const div = document.createElement('div');
    div.className = 'photo-item';
    div.innerHTML = `
        <img src="${data.photoURL}" alt="Photo by ${data.uploaderName}">
        <div class="photo-overlay">
            <div class="photo-uploader">${data.uploaderName}</div>
            ${data.message ? `<div class="photo-caption">${data.message}</div>` : ''}
        </div>
    `;
    div.onclick = () => openPhotoModal(data);
    return div;
}

// 메시지 로드
async function loadMessages() {
    try {
        const snapshot = await messagesCollection
            .orderBy('timestamp', 'desc')
            .get();
        
        const messageList = document.getElementById('messageList');
        messageList.innerHTML = '';
        
        snapshot.forEach(doc => {
            const data = doc.data();
            const messageItem = createMessageItem(doc.id, data);
            messageList.appendChild(messageItem);
        });
    } catch (error) {
        console.error('메시지 로드 실패:', error);
    }
}

// 메시지 아이템 생성
function createMessageItem(id, data) {
    const div = document.createElement('div');
    div.className = 'message-item';
    div.innerHTML = `
        <div class="message-header">
            <div class="message-author">${data.name}</div>
            <div class="message-date">${formatDate(data.timestamp)}</div>
        </div>
        <div class="message-text">${data.message}</div>
    `;
    return div;
}

// 사진 모달 열기
function openPhotoModal(photoData) {
    const modal = document.getElementById('photoViewModal');
    const modalPhoto = document.getElementById('modalPhoto');
    const photoUploader = document.getElementById('photoUploader');
    const photoMessage = document.getElementById('photoMessage');
    const photoDate = document.getElementById('photoDate');
    
    modalPhoto.src = photoData.photoURL;
    photoUploader.textContent = photoData.uploaderName;
    photoMessage.textContent = photoData.message || '';
    photoDate.textContent = formatDate(photoData.timestamp);
    
    modal.style.display = 'block';
}

// 사진 모달 닫기
function closePhotoModal() {
    document.getElementById('photoViewModal').style.display = 'none';
}

// 실시간 리스너 설정
function setupRealtimeListeners() {
    // 새 사진 추가 감지
    photosCollection.orderBy('timestamp', 'desc').limit(1)
        .onSnapshot(snapshot => {
            snapshot.docChanges().forEach(change => {
                if (change.type === 'added' && change.doc.data().timestamp) {
                    const photoGrid = document.getElementById('photoGrid');
                    if (photoGrid.children.length > 0) {
                        const newItem = createPhotoItem(change.doc.id, change.doc.data());
                        newItem.classList.add('fade-in');
                        photoGrid.insertBefore(newItem, photoGrid.firstChild);
                    }
                }
            });
        });
    
    // 새 메시지 추가 감지
    messagesCollection.orderBy('timestamp', 'desc').limit(1)
        .onSnapshot(snapshot => {
            snapshot.docChanges().forEach(change => {
                if (change.type === 'added' && change.doc.data().timestamp) {
                    const messageList = document.getElementById('messageList');
                    if (messageList.children.length > 0) {
                        const newItem = createMessageItem(change.doc.id, change.doc.data());
                        newItem.classList.add('fade-in');
                        messageList.insertBefore(newItem, messageList.firstChild);
                    }
                }
            });
        });
}

// 업로드 핸들러 설정
function setupUploadHandlers() {
    const uploadArea = document.getElementById('uploadArea');
    const photoInput = document.getElementById('photoInput');
    
    if (uploadArea && photoInput) {
        uploadArea.addEventListener('click', () => photoInput.click());
        uploadArea.addEventListener('dragover', handleDragOver);
        uploadArea.addEventListener('dragleave', handleDragLeave);
        uploadArea.addEventListener('drop', handleDrop);
        photoInput.addEventListener('change', handleFileSelect);
    }
}

// 드래그 오버 처리
function handleDragOver(e) {
    e.preventDefault();
    e.currentTarget.classList.add('dragover');
}

// 드래그 리브 처리
function handleDragLeave(e) {
    e.currentTarget.classList.remove('dragover');
}

// 드롭 처리
function handleDrop(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('dragover');
    
    const files = Array.from(e.dataTransfer.files);
    handleFiles(files);
}

// 파일 선택 처리
function handleFileSelect(e) {
    const files = Array.from(e.target.files);
    handleFiles(files);
}

// 파일 처리
function handleFiles(files) {
    const imageFiles = files.filter(file => file.type.startsWith('image/'));
    selectedFiles = imageFiles;
    displayPreview(imageFiles);
}

// 미리보기 표시
function displayPreview(files) {
    const preview = document.getElementById('photoPreview');
    preview.innerHTML = '';
    
    files.forEach((file, index) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const div = document.createElement('div');
            div.className = 'preview-item';
            div.innerHTML = `
                <img src="${e.target.result}" alt="Preview">
                <button class="preview-remove" onclick="removePreview(${index})">×</button>
            `;
            preview.appendChild(div);
        };
        reader.readAsDataURL(file);
    });
    
    // 사진이 추가되면 모달 스크롤을 아래로 이동
    setTimeout(() => {
        const modal = document.getElementById('uploadModal');
        if (modal && modal.style.display === 'block') {
            modal.scrollTop = modal.scrollHeight;
        }
    }, 100);
}

// 미리보기 제거
function removePreview(index) {
    selectedFiles.splice(index, 1);
    displayPreview(selectedFiles);
}

// 업로드 모달 열기
function openUploadModal() {
    document.getElementById('uploadModal').style.display = 'block';
}

// 업로드 모달 닫기
function closeUploadModal() {
    document.getElementById('uploadModal').style.display = 'none';
    selectedFiles = [];
    document.getElementById('photoPreview').innerHTML = '';
    document.getElementById('uploaderName').value = '';
    document.getElementById('photoMessage').value = '';
}

// 메시지 모달 열기
function openMessageModal() {
    document.getElementById('messageModal').style.display = 'block';
}

// 메시지 모달 닫기
function closeMessageModal() {
    document.getElementById('messageModal').style.display = 'none';
    document.getElementById('messageName').value = '';
    document.getElementById('messageContent').value = '';
}

// 이모지 추가
function addEmoji(emoji) {
    const messageContent = document.getElementById('messageContent');
    messageContent.value += emoji;
    messageContent.focus();
}

// 사진 업로드
async function uploadPhotos() {
    const uploaderName = document.getElementById('uploaderName').value.trim();
    const photoMessage = document.getElementById('photoMessage').value.trim();
    
    if (!uploaderName) {
        alert('이름을 입력해주세요!');
        return;
    }
    
    if (selectedFiles.length === 0) {
        alert('사진을 선택해주세요!');
        return;
    }
    
    showLoading(true);
    
    try {
        for (const file of selectedFiles) {
            // 이미지 리사이징
            const resizedFile = await resizeImage(file);
            
            // 파일 이름 생성
            const timestamp = Date.now();
            const fileName = `${timestamp}_${file.name}`;
            
            // Storage에 업로드
            const storageRef = storage.ref(`photos/${fileName}`);
            const uploadTask = await storageRef.put(resizedFile);
            const photoURL = await uploadTask.ref.getDownloadURL();
            
            // Firestore에 정보 저장
            await photosCollection.add({
                uploaderName: uploaderName,
                message: photoMessage,
                photoURL: photoURL,
                timestamp: firebase.firestore.FieldValue.serverTimestamp(),
                createdAt: new Date()
            });
        }
        
        alert('사진이 성공적으로 업로드되었습니다! 🎉');
        closeUploadModal();
    } catch (error) {
        console.error('업로드 실패:', error);
        alert('업로드 중 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
        showLoading(false);
    }
}

// 이미지 리사이징
function resizeImage(file) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                
                const maxWidth = 1200;
                const maxHeight = 1200;
                let width = img.width;
                let height = img.height;
                
                if (width > height) {
                    if (width > maxWidth) {
                        height *= maxWidth / width;
                        width = maxWidth;
                    }
                } else {
                    if (height > maxHeight) {
                        width *= maxHeight / height;
                        height = maxHeight;
                    }
                }
                
                canvas.width = width;
                canvas.height = height;
                ctx.drawImage(img, 0, 0, width, height);
                
                canvas.toBlob((blob) => {
                    resolve(new File([blob], file.name, { type: 'image/jpeg' }));
                }, 'image/jpeg', 0.9);
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    });
}

// 메시지 제출
async function submitMessage() {
    const messageName = document.getElementById('messageName').value.trim();
    const messageContent = document.getElementById('messageContent').value.trim();
    
    if (!messageName || !messageContent) {
        alert('이름과 메시지를 모두 입력해주세요!');
        return;
    }
    
    showLoading(true);
    
    try {
        await messagesCollection.add({
            name: messageName,
            message: messageContent,
            timestamp: firebase.firestore.FieldValue.serverTimestamp(),
            createdAt: new Date(),
            type: 'text'
        });
        
        alert('메시지가 성공적으로 등록되었습니다! 💌');
        closeMessageModal();
    } catch (error) {
        console.error('메시지 저장 실패:', error);
        alert('메시지 저장 중 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
        showLoading(false);
    }
}

// 날짜 포맷
function formatDate(timestamp) {
    if (!timestamp) return '';
    
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return '방금 전';
    if (minutes < 60) return `${minutes}분 전`;
    if (hours < 24) return `${hours}시간 전`;
    if (days < 7) return `${days}일 전`;
    
    return date.toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

// 로딩 표시
function showLoading(show) {
    const spinner = document.getElementById('loadingSpinner');
    spinner.style.display = show ? 'flex' : 'none';
}

// 모달 외부 클릭 시 닫기
window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
        
        // 폼 초기화
        if (event.target.id === 'uploadModal') {
            selectedFiles = [];
            document.getElementById('photoPreview').innerHTML = '';
            document.getElementById('uploaderName').value = '';
            document.getElementById('photoMessage').value = '';
        } else if (event.target.id === 'messageModal') {
            document.getElementById('messageName').value = '';
            document.getElementById('messageContent').value = '';
        }
    }
}