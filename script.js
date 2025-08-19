// 전역 변수
let selectedFiles = [];

// DOM 로드 완료 시 실행
document.addEventListener('DOMContentLoaded', () => {
    initializeEventListeners();
    loadRecentContent();
});

// 이벤트 리스너 초기화
function initializeEventListeners() {
    // 업로드 영역 이벤트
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
            // 파일 이름 생성
            const timestamp = Date.now();
            const fileName = `${timestamp}_${file.name}`;
            
            // Storage에 업로드
            const storageRef = storage.ref(`photos/${fileName}`);
            const uploadTask = await storageRef.put(file);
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
        loadRecentContent();
    } catch (error) {
        console.error('업로드 실패:', error);
        alert('업로드 중 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
        showLoading(false);
    }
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
        loadRecentContent();
    } catch (error) {
        console.error('메시지 저장 실패:', error);
        alert('메시지 저장 중 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
        showLoading(false);
    }
}

// 최근 콘텐츠 로드
async function loadRecentContent() {
    try {
        // 최근 사진 로드
        const photosSnapshot = await photosCollection
            .orderBy('timestamp', 'desc')
            .limit(6)
            .get();
        
        const photosGrid = document.getElementById('recent-photos');
        photosGrid.innerHTML = '';
        
        photosSnapshot.forEach(doc => {
            const data = doc.data();
            const photoItem = document.createElement('div');
            photoItem.className = 'recent-photo-item';
            photoItem.innerHTML = `<img src="${data.photoURL}" alt="Photo by ${data.uploaderName}">`;
            photoItem.onclick = () => viewPhoto(data);
            photosGrid.appendChild(photoItem);
        });
        
        // 최근 메시지 로드
        const messagesSnapshot = await messagesCollection
            .orderBy('timestamp', 'desc')
            .limit(3)
            .get();
        
        const messagesList = document.getElementById('recent-messages');
        messagesList.innerHTML = '';
        
        messagesSnapshot.forEach(doc => {
            const data = doc.data();
            const messageCard = document.createElement('div');
            messageCard.className = 'message-card';
            messageCard.innerHTML = `
                <div class="message-author">${data.name}</div>
                <div class="message-content">${data.message}</div>
                <div class="message-time">${formatDate(data.timestamp)}</div>
            `;
            messagesList.appendChild(messageCard);
        });
    } catch (error) {
        console.error('콘텐츠 로드 실패:', error);
    }
}

// 사진 상세보기
function viewPhoto(photoData) {
    // 갤러리 페이지로 이동하거나 모달로 표시
    window.location.href = 'gallery.html';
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
    
    return date.toLocaleDateString('ko-KR');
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