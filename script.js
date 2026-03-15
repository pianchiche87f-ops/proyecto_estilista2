// ─── Estado global ───────────────────────────────────────────────────────────
let appointments = JSON.parse(localStorage.getItem('appointments')) || [];

let services = JSON.parse(localStorage.getItem('services')) || [
    { name: 'Corte de Cabello', desc: 'Cortes modernos y clásicos adaptados a tu estilo', price: 'Desde $25', icon: 'bi-scissors', img: 'https://images.unsplash.com/photo-1562322140-8baeececf3df?w=400' },
    { name: 'Coloración', desc: 'Tintes, mechas y balayage con productos premium', price: 'Desde $50', icon: 'bi-palette', img: 'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=400' },
    { name: 'Tratamientos', desc: 'Hidratación, keratina y cuidado capilar profundo', price: 'Desde $40', icon: 'bi-droplet', img: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=400' }
];

// ─── Inicialización ───────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function () {
    renderServices();
    renderGallery();
    renderAdminServices();
    renderAppointmentsTable();
    populateServiceSelect();
    loadWhatsappConfig();
    setupDatePicker();
});

// ─── Smooth scroll ────────────────────────────────────────────────────────────
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            const navbarCollapse = document.querySelector('.navbar-collapse');
            if (navbarCollapse && navbarCollapse.classList.contains('show')) {
                navbarCollapse.classList.remove('show');
            }
        }
    });
});

// ─── Navbar scroll ────────────────────────────────────────────────────────────
window.addEventListener('scroll', function () {
    const navbar = document.querySelector('.navbar');
    navbar.style.backgroundColor = window.scrollY > 50 ? '#000' : '';
});

// ─── Renderizar servicios en la página ───────────────────────────────────────
function renderServices() {
    const container = document.getElementById('serviciosContainer');
    if (!container) return;
    container.innerHTML = services.map((s, i) => `
        <div class="col-md-4">
            <div class="card h-100 shadow-sm">
                <img src="${s.img}" class="card-img-top" alt="${s.name}" style="height:200px;object-fit:cover;"
                    onerror="this.src='https://via.placeholder.com/400x200?text=Sin+imagen'">
                <div class="card-body text-center">
                    <h5 class="card-title">${s.name}</h5>
                    <p class="card-text text-muted">${s.desc}</p>
                    <span class="badge bg-primary fs-6">${s.price}</span>
                    <div class="mt-3">
                        <button class="btn btn-outline-primary btn-sm" data-bs-toggle="modal" data-bs-target="#citaModal"
                            onclick="preselectService('${s.name}')">
                            <i class="bi bi-calendar-check"></i> Reservar Cita
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

// ─── Galería ──────────────────────────────────────────────────────────────────
const galleryImages = [
    'https://images.unsplash.com/photo-1562322140-8baeececf3df?w=400',
    'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=400',
    'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=400',
    'https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?w=400',
    'https://images.unsplash.com/photo-1633681926022-84c23e8cb2d6?w=400',
    'https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?w=400'
];

function renderGallery() {
    const gallery = document.getElementById('gallery');
    if (!gallery) return;
    gallery.innerHTML = galleryImages.map((imgSrc, index) => `
        <div class="col-md-4 col-sm-6">
            <div class="gallery-item">
                <img src="${imgSrc}" alt="Trabajo ${index + 1}" class="img-fluid">
            </div>
        </div>
    `).join('');
}

// ─── Selector de servicios en formulario de cita ──────────────────────────────
function populateServiceSelect() {
    const select = document.getElementById('serviceSelect');
    if (!select) return;
    select.innerHTML = '<option value="">Seleccionar...</option>' +
        services.map(s => `<option value="${s.name}">${s.name} - ${s.price}</option>`).join('');
}

// ─── Configuración de fecha y slots de hora ───────────────────────────────────
const SLOT_INTERVAL_MIN = 30; // minutos entre citas
const HOUR_START = 9;         // 09:00
const HOUR_END = 19;          // hasta las 19:00 (última cita a las 18:30)

function setupDatePicker() {
    const dateInput = document.getElementById('appointmentDate');
    if (!dateInput) return;
    dateInput.min = new Date().toISOString().split('T')[0];
    dateInput.addEventListener('change', function () {
        populateTimeSlots(this.value);
    });
}

function generateTimeSlots() {
    const slots = [];
    for (let h = HOUR_START; h < HOUR_END; h++) {
        for (let m = 0; m < 60; m += SLOT_INTERVAL_MIN) {
            const hh = String(h).padStart(2, '0');
            const mm = String(m).padStart(2, '0');
            slots.push(`${hh}:${mm}`);
        }
    }
    return slots;
}

function populateTimeSlots(date) {
    const select = document.getElementById('timeSelect');
    if (!select) return;

    const occupied = appointments
        .filter(app => app.date === date)
        .map(app => app.time);

    const slots = generateTimeSlots();
    select.innerHTML = '<option value="">Selecciona una hora...</option>' +
        slots.map(slot => {
            const taken = occupied.includes(slot);
            return `<option value="${slot}" ${taken ? 'disabled' : ''}>${slot}${taken ? ' — Ocupado' : ''}</option>`;
        }).join('');
}

// ─── Formulario de citas ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function () {
    const appointmentForm = document.getElementById('appointmentForm');
    if (appointmentForm) {
        appointmentForm.addEventListener('submit', function (e) {
            e.preventDefault();
            const formData = new FormData(this);
            const name = formData.get('name');
            const phone = formData.get('phone');
            const service = formData.get('service');
            const date = formData.get('date');
            const time = formData.get('time');

            const conflict = appointments.find(app => app.date === date && app.time === time);
            if (conflict) {
                alert('Lo siento, esa fecha y hora ya están ocupadas. Por favor elige otra.');
                return;
            }

            appointments.push({ name, phone, service, date, time });
            localStorage.setItem('appointments', JSON.stringify(appointments));
            renderAppointmentsTable();

            const message = `Hola ${name}, tu cita para ${service} el ${date} a las ${time} ha sido confirmada.`;
            sendWhatsAppMessage(phone, message);

            alert('¡Cita reservada exitosamente! Te enviaremos una confirmación por WhatsApp.');
            bootstrap.Modal.getInstance(document.getElementById('citaModal')).hide();
            this.reset();
            document.getElementById('timeSelect').innerHTML = '<option value="">Selecciona una fecha primero</option>';
        });
    }

    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.addEventListener('submit', function (e) {
            e.preventDefault();
            alert('¡Gracias por tu mensaje! Te contactaremos pronto.');
            this.reset();
        });
    }
});

// ─── Admin: tabla de citas ────────────────────────────────────────────────────
function renderAppointmentsTable() {
    const tbody = document.getElementById('appointmentsTableBody');
    if (!tbody) return;
    if (appointments.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No hay citas registradas</td></tr>';
        return;
    }
    tbody.innerHTML = appointments.map((app, i) => `
        <tr>
            <td>${app.name}</td>
            <td>${app.phone}</td>
            <td>${app.service}</td>
            <td>${app.date}</td>
            <td>${app.time}</td>
            <td>
                <button class="btn btn-success btn-sm" onclick="sendWhatsAppMessage('${app.phone}', 'Hola ${app.name}, recordatorio de tu cita para ${app.service} el ${app.date} a las ${app.time}.')">
                    <i class="bi bi-whatsapp"></i>
                </button>
                <button class="btn btn-danger btn-sm ms-1" onclick="deleteAppointment(${i})">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function deleteAppointment(index) {
    if (confirm('¿Eliminar esta cita?')) {
        appointments.splice(index, 1);
        localStorage.setItem('appointments', JSON.stringify(appointments));
        renderAppointmentsTable();
    }
}

function downloadExcel() {
    const data = appointments.map(app => ({
        Nombre: app.name,
        Telefono: app.phone,
        Servicio: app.service,
        Fecha: app.date,
        Hora: app.time
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Citas');
    XLSX.writeFile(wb, 'citas.xlsx');
}

// ─── Admin: gestión de servicios ─────────────────────────────────────────────
function renderAdminServices() {
    const container = document.getElementById('adminServicesList');
    if (!container) return;
    if (services.length === 0) {
        container.innerHTML = '<p class="text-muted">No hay servicios. Agrega uno.</p>';
        return;
    }
    container.innerHTML = services.map((s, i) => `
        <div class="d-flex align-items-center border rounded p-2 mb-2 gap-3">
            <img src="${s.img}" alt="${s.name}" style="width:60px;height:60px;object-fit:cover;border-radius:6px;"
                onerror="this.src='https://via.placeholder.com/60?text=?'">
            <div class="flex-grow-1">
                <strong>${s.name}</strong>
                <span class="badge bg-secondary ms-2">${s.price}</span>
                <div class="text-muted small">${s.desc}</div>
            </div>
            <div class="d-flex gap-1">
                <button class="btn btn-outline-primary btn-sm" onclick="openEditServiceModal(${i})">
                    <i class="bi bi-pencil"></i>
                </button>
                <button class="btn btn-outline-danger btn-sm" onclick="deleteService(${i})">
                    <i class="bi bi-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

function saveServices() {
    localStorage.setItem('services', JSON.stringify(services));
    renderServices();
    renderAdminServices();
    populateServiceSelect();
}

function deleteService(index) {
    if (confirm('¿Eliminar este servicio?')) {
        services.splice(index, 1);
        saveServices();
    }
}

// ─── Modal agregar/editar servicio ────────────────────────────────────────────
function openAddServiceModal() {
    document.getElementById('serviceEditTitle').textContent = 'Agregar Servicio';
    document.getElementById('editServiceIndex').value = -1;
    document.getElementById('editServiceName').value = '';
    document.getElementById('editServiceDesc').value = '';
    document.getElementById('editServicePrice').value = '';
    document.getElementById('editServiceImgUrl').value = '';
    document.getElementById('editServiceImgFile').value = '';
    document.getElementById('editServiceImgPreview').classList.add('d-none');
    switchImgTab('url', document.querySelector('#imgInputTabs .nav-link'));
    bootstrap.Modal.getOrCreateInstance(document.getElementById('serviceEditModal')).show();
}

function openEditServiceModal(index) {
    const s = services[index];
    document.getElementById('serviceEditTitle').textContent = 'Editar Servicio';
    document.getElementById('editServiceIndex').value = index;
    document.getElementById('editServiceName').value = s.name;
    document.getElementById('editServiceDesc').value = s.desc;
    document.getElementById('editServicePrice').value = s.price;

    // Si la imagen es base64 (subida) mostramos en tab archivo, si no en URL
    if (s.img && s.img.startsWith('data:')) {
        switchImgTab('file', document.querySelectorAll('#imgInputTabs .nav-link')[1]);
        document.getElementById('editServiceImgUrl').value = '';
    } else {
        switchImgTab('url', document.querySelectorAll('#imgInputTabs .nav-link')[0]);
        document.getElementById('editServiceImgUrl').value = s.img || '';
    }
    document.getElementById('editServiceImgFile').value = '';
    showImgPreview(s.img);
    bootstrap.Modal.getOrCreateInstance(document.getElementById('serviceEditModal')).show();
}

function switchImgTab(tab, btn) {
    document.getElementById('imgTabUrl').classList.toggle('d-none', tab !== 'url');
    document.getElementById('imgTabFile').classList.toggle('d-none', tab !== 'file');
    document.querySelectorAll('#imgInputTabs .nav-link').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
}

function showImgPreview(src) {
    const preview = document.getElementById('editServiceImgPreview');
    if (src) {
        preview.src = src;
        preview.classList.remove('d-none');
    } else {
        preview.classList.add('d-none');
    }
}

// Preview en tiempo real al escribir URL
document.addEventListener('DOMContentLoaded', function () {
    const urlInput = document.getElementById('editServiceImgUrl');
    if (urlInput) {
        urlInput.addEventListener('input', function () {
            showImgPreview(this.value);
        });
    }

    const fileInput = document.getElementById('editServiceImgFile');
    if (fileInput) {
        fileInput.addEventListener('change', function () {
            const file = this.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = e => showImgPreview(e.target.result);
                reader.readAsDataURL(file);
            }
        });
    }
});

function saveService() {
    const index = parseInt(document.getElementById('editServiceIndex').value);
    const name = document.getElementById('editServiceName').value.trim();
    const desc = document.getElementById('editServiceDesc').value.trim();
    const price = document.getElementById('editServicePrice').value.trim();

    if (!name) { alert('El nombre del servicio es obligatorio.'); return; }

    const urlTab = !document.getElementById('imgTabUrl').classList.contains('d-none');
    const fileInput = document.getElementById('editServiceImgFile');
    const urlInput = document.getElementById('editServiceImgUrl').value.trim();

    function applyService(imgSrc) {
        const service = { name, desc, price, img: imgSrc };
        if (index === -1) {
            services.push(service);
        } else {
            services[index] = service;
        }
        saveServices();
        bootstrap.Modal.getInstance(document.getElementById('serviceEditModal')).hide();
    }

    if (!urlTab && fileInput.files[0]) {
        // Leer archivo como base64
        const reader = new FileReader();
        reader.onload = e => applyService(e.target.result);
        reader.readAsDataURL(fileInput.files[0]);
    } else {
        // Usar URL o imagen existente
        const existingImg = index >= 0 ? services[index].img : '';
        applyService(urlInput || existingImg || 'https://via.placeholder.com/400x200?text=Servicio');
    }
}

// ─── Preseleccionar servicio desde tarjeta ────────────────────────────────────
function preselectService(serviceName) {
    const select = document.getElementById('serviceSelect');
    if (select) select.value = serviceName;
}

// ─── WhatsApp ─────────────────────────────────────────────────────────────────
function sendWhatsAppMessage(phone, message) {
    const url = `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
}

function loadWhatsappConfig() {
    const number = localStorage.getItem('salonWhatsapp') || '';
    const input = document.getElementById('salonWhatsapp');
    if (input) input.value = number;
    updateWhatsappLinks(number);
}

function saveWhatsappNumber() {
    const number = document.getElementById('salonWhatsapp').value.trim();
    localStorage.setItem('salonWhatsapp', number);
    updateWhatsappLinks(number);
    const msg = document.getElementById('whatsappSaveMsg');
    if (msg) { msg.classList.remove('d-none'); setTimeout(() => msg.classList.add('d-none'), 3000); }
}

function updateWhatsappLinks(number) {
    const link = document.getElementById('whatsappContactLink');
    const footer = document.getElementById('footerWhatsapp');
    const url = number ? `https://wa.me/${number}` : '#';
    if (link) link.href = url;
    if (footer) footer.href = url;
}
