// 全局变量
let currentUser = null;
let evidenceFiles = [];
let reports = [];
let reviews = [];
let isDriving = false;
let blacklist = JSON.parse(localStorage.getItem('blacklist') || '[]');

// DOM 元素
const authPage = document.getElementById('auth-page');
const mainPage = document.getElementById('main-page');
const reportPage = document.getElementById('report-page');
const reviewPage = document.getElementById('review-page');

const loginBtn = document.getElementById('login-btn');
const registerBtn = document.getElementById('register-btn');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');

const logoutBtn = document.getElementById('logout-btn');
const reportBtn = document.getElementById('report-btn');
const reviewBtn = document.getElementById('review-btn');
const backBtn = document.getElementById('back-btn');
const submitReportBtn = document.getElementById('submit-report-btn');
const backToMainBtn = document.getElementById('back-to-main-btn');

const photoBtn = document.getElementById('photo-btn');
const videoBtn = document.getElementById('video-btn');
const evidencePreview = document.getElementById('evidence-preview');
const locationInput = document.getElementById('location');
const timestampInput = document.getElementById('timestamp');

// 页面切换函数
function showPage(page) {
    authPage.style.display = 'none';
    mainPage.style.display = 'none';
    reportPage.style.display = 'none';
    reviewPage.style.display = 'none';
    page.style.display = 'block';
}

// 登录/注册切换
loginBtn.addEventListener('click', () => {
    loginBtn.classList.add('active');
    registerBtn.classList.remove('active');
    loginForm.style.display = 'block';
    registerForm.style.display = 'none';
});

registerBtn.addEventListener('click', () => {
    registerBtn.classList.add('active');
    loginBtn.classList.remove('active');
    registerForm.style.display = 'block';
    loginForm.style.display = 'none';
});

// 登录表单提交
loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const phone = document.getElementById('login-phone').value;
    const password = document.getElementById('login-password').value;
    
    // 验证手机号格式
    if (!/^1[3-9]\d{9}$/.test(phone)) {
        alert('请输入正确的手机号');
        return;
    }
    
    // 验证密码长度
    if (password.length < 6) {
        alert('密码长度至少6位');
        return;
    }
    
    // 检查用户是否在黑名单中
    if (checkBlacklist(phone)) {
        alert('您的账号已被封禁，无法登录');
        return;
    }
    
    // 模拟登录验证
    currentUser = { phone, role: 'user' };
    showPage(mainPage);
    loadReportHistory();
});

// 注册表单提交
registerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const phone = document.getElementById('reg-phone').value;
    const idcard = document.getElementById('reg-idcard').value;
    const password = document.getElementById('reg-password').value;
    
    // 验证手机号格式
    if (!/^1[3-9]\d{9}$/.test(phone)) {
        alert('请输入正确的手机号');
        return;
    }
    
    // 验证身份证号格式
    if (!/^[1-9]\d{5}(18|19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$/.test(idcard)) {
        alert('请输入正确的身份证号');
        return;
    }
    
    // 验证密码长度
    if (password.length < 6) {
        alert('密码长度至少6位');
        return;
    }
    
    // 检查用户是否在黑名单中
    if (checkBlacklist(phone)) {
        alert('您的账号已被封禁，无法注册');
        return;
    }
    
    // 模拟注册和实名认证
    currentUser = { phone, idcard, role: 'user' };
    showPage(mainPage);
    loadReportHistory();
});

// 退出登录
logoutBtn.addEventListener('click', () => {
    currentUser = null;
    showPage(authPage);
});

// 开始举报
reportBtn.addEventListener('click', () => {
    showPage(reportPage);
    // 自动采集地理位置和时间戳
    getLocation();
    setTimestamp();
    // 清空之前的证据
    evidenceFiles = [];
    updateEvidencePreview();
});

// 审核举报
reviewBtn.addEventListener('click', () => {
    // 模拟管理员权限检查
    if (currentUser && currentUser.phone === '13800138000') {
        showPage(reviewPage);
        loadReviewList();
    } else {
        alert('您没有审核权限');
    }
});

// 返回主页面
backBtn.addEventListener('click', () => {
    showPage(mainPage);
});

// 返回主页面（从审核页面）
backToMainBtn.addEventListener('click', () => {
    showPage(mainPage);
});

// 拍照功能
photoBtn.addEventListener('click', () => {
    const violationType = document.getElementById('violation-type').value;
    if (!violationType) {
        alert('请先选择违法类型');
        return;
    }
    
    // 模拟调用相机
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = true;
    input.addEventListener('change', (e) => {
        const files = Array.from(e.target.files);
        
        // 根据违法类型验证图片数量
        if (files.length < 3) {
            alert('根据GA/T 832-2014标准，至少需要3张图片作为证据');
            return;
        }
        
        files.forEach(file => {
            if (file.type.startsWith('image/')) {
                // 隐私脱敏处理
                const maskedFile = privacyMasking(file);
                evidenceFiles.push(maskedFile);
            }
        });
        updateEvidencePreview();
    });
    input.click();
});

// 视频功能
videoBtn.addEventListener('click', () => {
    // 模拟调用相机
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'video/*';
    input.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file && file.type.startsWith('video/')) {
            // 验证视频时长
            const video = document.createElement('video');
            video.src = URL.createObjectURL(file);
            video.onloadedmetadata = () => {
                if (video.duration < 10) {
                    alert('根据GA/T 995-2020标准，视频时长至少需要10秒');
                    return;
                }
                // 隐私脱敏处理
                const maskedFile = privacyMasking(file);
                evidenceFiles.push(maskedFile);
                updateEvidencePreview();
            };
        }
    });
    input.click();
});

// 更新证据预览
function updateEvidencePreview() {
    evidencePreview.innerHTML = '';
    evidenceFiles.forEach((file, index) => {
        const item = document.createElement('div');
        item.className = 'evidence-item';
        
        if (file.type.startsWith('image/')) {
            const img = document.createElement('img');
            img.src = URL.createObjectURL(file);
            item.appendChild(img);
        } else if (file.type.startsWith('video/')) {
            const video = document.createElement('video');
            video.src = URL.createObjectURL(file);
            video.controls = true;
            item.appendChild(video);
        }
        
        const removeBtn = document.createElement('button');
        removeBtn.className = 'remove-btn';
        removeBtn.textContent = '×';
        removeBtn.addEventListener('click', () => {
            evidenceFiles.splice(index, 1);
            updateEvidencePreview();
        });
        item.appendChild(removeBtn);
        evidencePreview.appendChild(item);
    });
}

// 获取地理位置
function getLocation() {
    if (navigator.geolocation) {
        // 使用高精度定位
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                const accuracy = position.coords.accuracy;
                
                // 验证定位精度
                if (accuracy > 100) {
                    alert('定位精度不足，请尝试在开阔地带获取位置');
                    locationInput.value = '定位精度不足';
                    return;
                }
                
                // 模拟地理编码
                locationInput.value = `北京市朝阳区建国路 (${lat.toFixed(6)}, ${lng.toFixed(6)})`;
            },
            (error) => {
                locationInput.value = '无法获取位置信息';
                alert('无法获取位置信息，请确保开启定位服务并授予权限');
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            }
        );
    } else {
        locationInput.value = '浏览器不支持地理定位';
        alert('浏览器不支持地理定位，无法提交举报');
    }
}

// 设置时间戳
function setTimestamp() {
    // 使用服务器时间（模拟）
    const now = new Date();
    const serverTime = now.toISOString();
    timestampInput.value = now.toLocaleString('zh-CN');
    // 存储服务器时间用于验证
    sessionStorage.setItem('serverTime', serverTime);
}

// 提交举报
submitReportBtn.addEventListener('click', () => {
    const violationType = document.getElementById('violation-type').value;
    const description = document.getElementById('description').value;
    const location = locationInput.value;
    const timestamp = timestampInput.value;
    
    if (!violationType) {
        alert('请选择违法类型');
        return;
    }
    
    if (evidenceFiles.length === 0) {
        alert('请上传证据');
        return;
    }
    
    if (!location || location === '无法获取位置信息' || location === '浏览器不支持地理定位' || location === '定位精度不足') {
        alert('无法获取位置信息，无法提交举报');
        return;
    }
    
    // 模拟数据加密和上传
    alert('正在上传举报信息...');
    
    // 模拟上传进度
    setTimeout(() => {
        // AI辅助审核
        const aiResult = aiReview(violationType, evidenceFiles, location, timestamp);
        
        if (!aiResult.passed) {
            alert(`AI审核未通过：${aiResult.reason}`);
            return;
        }
        
        // 创建举报记录
        const report = {
            id: Date.now().toString(),
            userId: currentUser.phone,
            violationType,
            description,
            location,
            timestamp,
            evidenceCount: evidenceFiles.length,
            status: '待审核',
            submitTime: new Date().toLocaleString('zh-CN')
        };
        
        // 存储到本地存储（模拟服务器存储）
        let storedReports = JSON.parse(localStorage.getItem('reports') || '[]');
        storedReports.push(report);
        localStorage.setItem('reports', JSON.stringify(storedReports));
        
        // 更新本地数据
        reports.push(report);
        reviews.push(report);
        
        // 清空证据文件
        evidenceFiles = [];
        
        alert('举报提交成功！');
        showPage(mainPage);
        loadReportHistory();
    }, 1500);
});

// 加载举报历史
function loadReportHistory() {
    const historyList = document.getElementById('history-list');
    historyList.innerHTML = '';
    
    // 从本地存储读取数据
    const storedReports = JSON.parse(localStorage.getItem('reports') || '[]');
    if (storedReports.length > 0) {
        reports = storedReports;
        reviews = reports.filter(r => r.status === '待审核');
    }
    
    if (reports.length === 0) {
        historyList.innerHTML = '<p>暂无举报历史</p>';
        return;
    }
    
    reports.forEach(report => {
        const item = document.createElement('div');
        item.className = 'history-item';
        item.innerHTML = `
            <h3>${getViolationTypeName(report.violationType)}</h3>
            <p>${report.location}</p>
            <p>${report.timestamp}</p>
            <p class="status">状态：${report.status}</p>
        `;
        historyList.appendChild(item);
    });
}

// 获取违法类型名称
function getViolationTypeName(type) {
    const types = {
        'red_light': '闯红灯',
        'cross_line': '压实线变道/掉头',
        'wrong_lane': '不按导向车道行驶',
        'reverse': '逆向行驶',
        'non_motor': '占用非机动车道',
        'illegal_park': '违章停车',
        'emergency_lane': '占用应急车道',
        'fire_lane': '占用消防通道',
        'blind_lane': '占用盲道',
        'fake_plate': '遮挡/伪造号牌',
        'spill': '抛洒滴漏',
        'litter': '车窗抛物'
    };
    return types[type] || type;
}

// 加载审核列表
function loadReviewList() {
    const reviewList = document.getElementById('review-list');
    reviewList.innerHTML = '';
    
    if (reviews.length === 0) {
        reviewList.innerHTML = '<p>暂无待审核的举报</p>';
        return;
    }
    
    reviews.forEach(review => {
        const item = document.createElement('div');
        item.className = 'review-item';
        item.innerHTML = `
            <h3>${getViolationTypeName(review.violationType)}</h3>
            <p>${review.location}</p>
            <p>${review.timestamp}</p>
            <p>${review.description}</p>
            <p>证据数量：${review.evidenceCount}</p>
            <div class="review-actions">
                <button class="approve-btn" data-id="${review.id}">通过</button>
                <button class="reject-btn" data-id="${review.id}">驳回</button>
            </div>
        `;
        reviewList.appendChild(item);
    });
    
    // 添加审核按钮事件
    document.querySelectorAll('.approve-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.dataset.id;
            updateReviewStatus(id, '通过');
        });
    });
    
    document.querySelectorAll('.reject-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.dataset.id;
            updateReviewStatus(id, '驳回');
        });
    });
}

// 更新审核状态
function updateReviewStatus(id, status) {
    const reviewIndex = reviews.findIndex(r => r.id === id);
    const reportIndex = reports.findIndex(r => r.id === id);
    
    if (reviewIndex !== -1) {
        reviews[reviewIndex].status = status;
        reviews.splice(reviewIndex, 1);
    }
    
    if (reportIndex !== -1) {
        reports[reportIndex].status = status;
    }
    
    // 更新本地存储
    localStorage.setItem('reports', JSON.stringify(reports));
    
    loadReviewList();
    loadReportHistory();
}

// AI辅助审核
function aiReview(violationType, evidenceFiles, location, timestamp) {
    // 检查证据数量
    if (evidenceFiles.length < 3) {
        return { passed: false, reason: '证据数量不足，至少需要3张图片' };
    }
    
    // 检查位置信息
    if (!location || location.includes('无法获取') || location.includes('精度不足')) {
        return { passed: false, reason: '位置信息无效' };
    }
    
    // 检查时间戳
    if (!timestamp) {
        return { passed: false, reason: '时间戳无效' };
    }
    
    // 针对不同违法类型的特殊检查
    switch (violationType) {
        case 'red_light':
            // 检查是否有足够的图片展示闯红灯过程
            if (evidenceFiles.length < 3) {
                return { passed: false, reason: '闯红灯需要至少3张图片展示完整过程' };
            }
            break;
        case 'illegal_park':
            // 检查是否有足够的图片展示违停情况
            if (evidenceFiles.length < 2) {
                return { passed: false, reason: '违停需要至少2张图片展示周边环境和车牌' };
            }
            break;
        default:
            break;
    }
    
    // 模拟AI审核通过
    return { passed: true, reason: '证据符合要求' };
}

// 检测驾驶状态
function detectDriving() {
    if (window.DeviceMotionEvent) {
        window.addEventListener('devicemotion', (e) => {
            const acceleration = e.accelerationIncludingGravity;
            const speed = Math.sqrt(acceleration.x * acceleration.x + acceleration.y * acceleration.y + acceleration.z * acceleration.z);
            
            // 简单判断：如果加速度超过一定阈值，认为用户在驾驶
            if (speed > 20) {
                isDriving = true;
                // 锁定拍摄按钮
                photoBtn.disabled = true;
                videoBtn.disabled = true;
                alert('根据法律法规，严禁驾驶人在驾驶过程中操作手机拍摄举报，请使用行车记录仪视频或由同行乘客举报');
            } else {
                isDriving = false;
                photoBtn.disabled = false;
                videoBtn.disabled = false;
            }
        });
    }
}

// 隐私脱敏处理
function privacyMasking(file) {
    // 模拟隐私脱敏处理
    console.log('正在对文件进行隐私脱敏处理...');
    // 实际应用中，这里应该对图片进行面部识别和车牌识别，然后进行打码处理
    return file;
}

// 检查用户是否在黑名单中
function checkBlacklist(phone) {
    return blacklist.includes(phone);
}

// 添加用户到黑名单
function addToBlacklist(phone) {
    if (!blacklist.includes(phone)) {
        blacklist.push(phone);
        localStorage.setItem('blacklist', JSON.stringify(blacklist));
    }
}

// 初始化
function init() {
    // 模拟数据
    reports = [
        {
            id: '1',
            userId: '13800138000',
            violationType: 'red_light',
            description: '车辆在红灯时越过停止线',
            location: '北京市朝阳区建国路',
            timestamp: '2026-03-10 12:30:00',
            evidenceCount: 3,
            status: '已通过',
            submitTime: '2026-03-10 12:35:00'
        },
        {
            id: '2',
            userId: '13800138000',
            violationType: 'illegal_park',
            description: '车辆停在禁停区域',
            location: '北京市海淀区中关村大街',
            timestamp: '2026-03-11 10:15:00',
            evidenceCount: 2,
            status: '待审核',
            submitTime: '2026-03-11 10:20:00'
        }
    ];
    
    reviews = reports.filter(r => r.status === '待审核');
    
    // 登录/注册切换
    loginBtn.addEventListener('click', () => {
        loginBtn.classList.add('active');
        registerBtn.classList.remove('active');
        loginForm.style.display = 'block';
        registerForm.style.display = 'none';
    });
    
    registerBtn.addEventListener('click', () => {
        registerBtn.classList.add('active');
        loginBtn.classList.remove('active');
        registerForm.style.display = 'block';
        loginForm.style.display = 'none';
    });
    
    // 启动驾驶检测
    detectDriving();
}

// 启动应用
init();