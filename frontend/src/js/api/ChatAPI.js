import Entity from './Entity';

export default class ChatAPI extends Entity {
  createUser(name, callback) {
    this.create({
      url: '/new-user',
      body: { name },
      callback: (err, response) => {
        if (err) callback(err, null);
        else callback(null, response);
      }
    });
  }
}
