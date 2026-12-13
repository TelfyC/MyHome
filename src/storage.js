// Keep user images local and associate them with the exact plan revision.
export async function gallery(plan) {
  const bytes = new TextEncoder().encode(JSON.stringify(plan))
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  const prefix = Array.from(new Uint8Array(digest)).join('.') + '/'
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('myhome', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('photos')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  function run(mode, operation) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction('photos', mode)
      const request = operation(tx.objectStore('photos'))
      tx.oncomplete = () => resolve(request.result)
      tx.onabort = () => reject(tx.error)
    })
  }
  return {
    read: (key) => run('readonly', (s) => s.get(prefix + key)),
    save: (key, file) => run('readwrite', (s) => s.put(file, prefix + key)),
    remove: (key) => run('readwrite', (s) => s.delete(prefix + key)),
    close: () => db.close(),
  }
}
