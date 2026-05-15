export default function createRequest(options) {
  const xhr = new XMLHttpRequest();
  xhr.open(options.method || 'GET', options.url);

  if (options.headers) {
    Object.entries(options.headers).forEach(([key, value]) => {
      xhr.setRequestHeader(key, value);
    });
  }

  xhr.onload = () => {
    if (xhr.status >= 200 && xhr.status < 300) {
      if (options.callback) {
        options.callback(null, JSON.parse(xhr.response));
      }
    } else {
      if (options.callback) {
        options.callback(new Error(`HTTP ${xhr.status}`), null);
      }
    }
  };

  xhr.onerror = () => {
    if (options.callback) {
      options.callback(new Error('Network error'), null);
    }
  };

  const body = options.body ? JSON.stringify(options.body) : null;
  xhr.send(body);
}
