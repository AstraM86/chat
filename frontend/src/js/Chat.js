import ChatAPI from "./api/ChatAPI";

export default class Chat {
  constructor(container) {
    this.container = container;
    this.api = new ChatAPI();
    this.websocket = null;
    this.currentUser = null;
    this.activeUsers = [];
  }

  init() {
    this.bindToDOM();
    this.registerEvents();
    this.showModal();
  }

  bindToDOM() {
    this.modalWrapper = document.createElement('div');
    this.modalWrapper.id = 'modal-wrapper';
    this.container.appendChild(this.modalWrapper);

    this.chatWrapper = document.createElement('div');
    this.chatWrapper.id = 'chat-wrapper';
    this.chatWrapper.classList.add('hidden');
    this.container.appendChild(this.chatWrapper);

    this.modalWrapper.innerHTML = `
      <div id="modal" class="modal__form active">
        <div class="modal__background"></div>
        <div class="modal__content">
          <div class="modal__header">Выберите псевдоним</div>
          <div class="modal__body">
            <div class="form__group">
              <input type="text" class="form__input" id="nickname-input" placeholder="Введите ваш никнейм">
              <div id="error-message" class="form__hint"></div>
            </div>
          </div>
          <div class="modal__footer">
            <div class="modal__ok" id="modal-ok-btn">Продолжить</div>
          </div>
        </div>
      </div>
    `;

    this.chatWrapper.innerHTML = `
      <div class="container">
        <div class="chat__container">
          <div class="chat__area">
            <div id="chat-messages" class="chat__messages-container"></div>
            <div class="chat__messages-input">
              <div class="form__group">
                <input type="text" id="message-input" class="form__input" placeholder="Type your message here">
              </div>
            </div>
          </div>
          <div id="user-list" class="chat__userlist"></div>
        </div>
      </div>
    `;
  }

  registerEvents() {
    const nicknameInput = document.getElementById('nickname-input');
    const okBtn = document.getElementById('modal-ok-btn');
    const messageInput = document.getElementById('message-input');

    okBtn.addEventListener('click', () => this.onEnterChatHandler());
    nicknameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.onEnterChatHandler();
    });
    messageInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.sendMessage();
    });
  }

  onEnterChatHandler() {
    const nicknameInput = document.getElementById('nickname-input');
    const errorDiv = document.getElementById('error-message');
    const name = nicknameInput.value.trim();
    if (!name) {
      errorDiv.textContent = 'Пожалуйста, введите имя';
      return;
    }

    this.api.createUser(name, (err, response) => {
      if (err) {
        errorDiv.textContent = 'Ошибка сервера';
        return;
      }
      if (response && response.status === 'ok') {
        this.currentUser = response.user;
        this.showChat();
        this.connectWebSocket();
      } else if (response && response.status === 'error') {
        errorDiv.textContent = response.message || 'Это имя уже занято';
      }
    });
  }

  showModal() {
    this.modalWrapper.classList.remove('hidden');
    this.chatWrapper.classList.add('hidden');
  }

  showChat() {
    this.modalWrapper.classList.add('hidden');
    this.chatWrapper.classList.remove('hidden');
  }

  connectWebSocket() {
    const isProduction = window.location.hostname !== 'localhost';
    const wsUrl = isProduction 
      ? 'wss://chat-backend.onrender.com'
      : 'ws://localhost:3000';

    console.log(`Connecting to WebSocket: ${wsUrl}`);

    this.websocket = new WebSocket(wsUrl);

    this.websocket.onopen = () => console.log('WebSocket подключен');
    this.websocket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (Array.isArray(data)) {
        this.activeUsers = data;
        this.renderUserList();
      } else if (data.type === 'send') {
        this.renderMessage(data);
      }
    };
    this.websocket.onclose = () => console.log('WebSocket отключен');
}

  sendMessage() {
    const messageInput = document.getElementById('message-input');
    const message = messageInput.value.trim();
    if (!message || !this.websocket) return;

    const payload = {
      type: 'send',
      message: message,
      user: this.currentUser
    };
    this.websocket.send(JSON.stringify(payload));
    messageInput.value = '';
  }

  renderMessage(data) {
    const container = document.getElementById('chat-messages');
    const msgDiv = document.createElement('div');
    msgDiv.className = 'message__container';
    const isMyMessage = this.currentUser && data.user.id === this.currentUser.id;
    msgDiv.classList.add(isMyMessage ? 'message__container-yourself' : 'message__container-interlocutor');

    const date = new Date();
    const timeStr = `${String(date.getHours()).padStart(2,'0')}:${String(date.getMinutes()).padStart(2,'0')}`;
    const dateStr = `${date.getDate()}.${date.getMonth()+1}.${date.getFullYear()}`;
    const authorName = isMyMessage ? 'You' : data.user.name;

    msgDiv.innerHTML = `
      <div class="message__header">${authorName}, ${timeStr} ${dateStr}</div>
      <div class="message__body">${data.message}</div>
    `;
    container.appendChild(msgDiv);
    container.scrollTop = container.scrollHeight;
  }

  renderUserList() {
    const userList = document.getElementById('user-list');
    userList.innerHTML = '';
    this.activeUsers.forEach(user => {
      const userDiv = document.createElement('div');
      userDiv.className = 'chat__user';
      const displayName = (this.currentUser && user.id === this.currentUser.id) ? 'You' : user.name;
      userDiv.textContent = displayName;
      if (this.currentUser && user.id === this.currentUser.id) {
        userDiv.style.color = '#20b1df';
        userDiv.style.fontWeight = 'bold';
      }
      userList.appendChild(userDiv);
    });
  }
}
