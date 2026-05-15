import createRequest from './createRequest';

export default class Entity {
  list(options) { return createRequest({ ...options, method: 'GET' }); }
  get(options)   { return createRequest({ ...options, method: 'GET' }); }
  create(options){ return createRequest({ ...options, method: 'POST' }); }
  update(options){ return createRequest({ ...options, method: 'PUT' }); }
  delete(options){ return createRequest({ ...options, method: 'DELETE' }); }
}
