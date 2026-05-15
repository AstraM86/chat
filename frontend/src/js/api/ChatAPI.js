import Entity from './Entity';

export default class ChatAPI extends Entity {
  constructor() {
    super();
    const isProduction = window.location.hostname !== 'localhost';
    this.baseUrl = isProduction 
      ? 'https://chat-zicw.onrender.com' 
      : '';
  }

  createUser(name, callback) {
    this.create({
      url: `${this.baseUrl}/new-user`,
      body: { name },
      callback: (err, response) => {
        if (err) callback(err, null);
        else callback(null, response);
      }
    });
  }
}
