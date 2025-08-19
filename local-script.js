// localStorage를 사용한 로컬 테스트 버전
// 데이터는 브라우저에 저장됩니다

// 전역 변수
let selectedFiles = [];

// 로컬 스토리지 키
const STORAGE_KEYS = {
    photos: 'birthday_photos',
    messages: 'birthday_messages'
};

// 로컬 스토리지에서 데이터 가져오기
function getLocalData(key) {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
}

// 로컬 스토리지에 데이터 저장
function saveLocalData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

// DOM 로드 완료 시 실행
document.addEventListener('DOMContentLoaded', () => {
    initializeEventListeners();
    loadRecentContent();
    
    // 샘플 데이터 추가 (첫 실행 시)
    if (getLocalData(STORAGE_KEYS.messages).length === 0) {
        addSampleData();
    }
});

// 샘플 데이터 추가
function addSampleData() {
    const sampleMessages = [
        {
            id: Date.now() + 1,
            name: '친구1',
            message: '은선아 생일 축하해! 🎂 항상 행복하길 바라~',
            timestamp: new Date().toISOString(),
            type: 'text'
        },
        {
            id: Date.now() + 2,
            name: '친구2',
            message: '42살 생일 축하축하! 우리 우정 영원하자 💕',
            timestamp: new Date(Date.now() - 3600000).toISOString(),
            type: 'text'
        }
    ];
    
    saveLocalData(STORAGE_KEYS.messages, sampleMessages);
}

// 이벤트 리스너 초기화
function initializeEventListeners() {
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
    document.getElementById('photoDescription').value = '';
    document.getElementById('photoMessage').value = '';
}


// 사진 업로드 (로컬 저장)
async function uploadPhotos() {
    const uploaderName = document.getElementById('uploaderName').value.trim();
    const photoDescription = document.getElementById('photoDescription').value.trim();
    const photoMessage = document.getElementById('photoMessage').value.trim();
    
    if (!uploaderName) {
        alert('이름을 입력해주세요!');
        return;
    }
    
    if (!photoDescription) {
        alert('사진에 대한 설명을 입력해주세요!');
        return;
    }
    
    if (!photoMessage) {
        alert('은선이에게 전하고 싶은 말을 입력해주세요!');
        return;
    }
    
    if (selectedFiles.length === 0) {
        alert('사진을 선택해주세요!');
        return;
    }
    
    showLoading(true);
    
    try {
        const photos = getLocalData(STORAGE_KEYS.photos);
        
        for (const file of selectedFiles) {
            console.log('파일 처리 중:', file.name, '크기:', (file.size / 1024 / 1024).toFixed(2) + 'MB');
            
            // 파일 크기 체크 (5MB 제한)
            if (file.size > 5 * 1024 * 1024) {
                alert(`파일 "${file.name}"이 너무 큽니다. 5MB 이하의 사진만 업로드 가능합니다.`);
                continue;
            }
            
            // 이미지 리사이징
            const resizedDataUrl = await resizeImageForStorage(file);
            
            const photoData = {
                id: Date.now() + Math.random(),
                uploaderName: uploaderName,
                description: photoDescription,
                message: photoMessage,
                photoURL: resizedDataUrl,
                timestamp: new Date().toISOString(),
                fileName: file.name
            };
            
            photos.unshift(photoData);
        }
        
        // localStorage 저장 시도
        try {
            saveLocalData(STORAGE_KEYS.photos, photos);
            console.log('저장 완료! 총 사진 수:', photos.length);
        } catch (storageError) {
            console.error('localStorage 저장 실패:', storageError);
            alert('저장 공간이 부족합니다. 브라우저 캐시를 정리하거나 기존 사진을 삭제해주세요.');
            return;
        }
        
        alert('사진이 성공적으로 업로드되었습니다! 🎉');
        closeUploadModal();
        loadRecentContent();
    } catch (error) {
        console.error('업로드 실패:', error);
        alert(`업로드 중 오류가 발생했습니다: ${error.message}`);
    } finally {
        showLoading(false);
    }
}

// 이미지 리사이징 (localStorage용)
function resizeImageForStorage(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                
                // 최대 크기 설정 (localStorage 절약을 위해 작게)
                const maxWidth = 800;
                const maxHeight = 800;
                let width = img.width;
                let height = img.height;
                
                // 비율 유지하며 리사이징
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
                
                // 품질을 낮춰서 용량 절약
                const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
                console.log('리사이징 완료:', width + 'x' + height, '데이터 크기:', (dataUrl.length / 1024).toFixed(2) + 'KB');
                resolve(dataUrl);
            };
            img.onerror = () => reject(new Error('이미지 로드 실패'));
            img.src = e.target.result;
        };
        reader.onerror = () => reject(new Error('파일 읽기 실패'));
        reader.readAsDataURL(file);
    });
}


// 최근 콘텐츠 로드
function loadRecentContent() {
    // 최근 사진 로드
    const photos = getLocalData(STORAGE_KEYS.photos);
    const photosGrid = document.getElementById('recent-photos');
    photosGrid.innerHTML = '';
    
    photos.slice(0, 6).forEach(photo => {
        const photoItem = document.createElement('div');
        photoItem.className = 'recent-photo-item';
        photoItem.innerHTML = `<img src="${photo.photoURL}" alt="Photo by ${photo.uploaderName}">`;
        photoItem.onclick = () => {
            const message = [];
            if (photo.description) message.push(`📍 ${photo.description}`);
            if (photo.message) message.push(`💌 ${photo.message}`);
            alert(`${photo.uploaderName}님의 사진\n\n${message.join('\n\n')}`);
        };
        photosGrid.appendChild(photoItem);
    });
    
    // 사진이 없으면 안내 메시지
    if (photos.length === 0) {
        photosGrid.innerHTML = '<p style="text-align: center; color: #999;">아직 업로드된 사진이 없습니다</p>';
    }
}

// 날짜 포맷
function formatDate(timestamp) {
    const date = new Date(timestamp);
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
            document.getElementById('photoDescription').value = '';
            document.getElementById('photoMessage').value = '';
        }
    }
}