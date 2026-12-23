// =============================================
//  LOCAL STORE — banco JSON local com a mesma API (subconjunto) do Firestore
// =============================================
// Usado automaticamente quando o Firebase não está configurado
// (config/serviceAccountKey.json ausente ou placeholder). Assim o app do aluno
// e o painel /admin funcionam de ponta a ponta em desenvolvimento.
// Os dados ficam em data/local-db.json (gerado no primeiro boot a partir do seed).
//
// Implementa só o que os models usam:
//   db.collection(c).doc(id).get/set/update/delete
//   db.collection(c).where(campo, '==', valor).limit(n).get()
//   db.collection(c).get()
//   db.batch().set/update/delete/commit
//   db.runTransaction(fn)  (fila: uma transação por vez, como o Firestore garante)
// =============================================

const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', 'data', 'local-db.json');

let data = {};
try {
  data = JSON.parse(fs.readFileSync(FILE, 'utf-8'));
} catch {
  data = {};
}

let saveTimer = null;
let filaTx = Promise.resolve();
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
    } catch (err) {
      console.error('Falha ao salvar data/local-db.json:', err.message);
    }
  }, 50);
}

const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const table = (name) => {
  if (!data[name]) data[name] = {};
  return data[name];
};

function docSnapshot(collection, id) {
  const raw = table(collection)[id];
  const ref = new DocRef(collection, id);
  return {
    id,
    ref,
    exists: raw !== undefined,
    data: () => clone(raw),
  };
}

class DocRef {
  constructor(collection, id) {
    this.collection = collection;
    this.id = id;
  }
  async get() { return docSnapshot(this.collection, this.id); }
  async set(value, opts = {}) {
    const t = table(this.collection);
    t[this.id] = opts.merge ? { ...(t[this.id] || {}), ...clone(value) } : clone(value);
    persist();
  }
  async update(value) {
    const t = table(this.collection);
    if (!t[this.id]) throw Object.assign(new Error(`Documento não encontrado: ${this.collection}/${this.id}`), { code: 5 });
    t[this.id] = { ...t[this.id], ...clone(value) };
    persist();
  }
  async delete() {
    delete table(this.collection)[this.id];
    persist();
  }
}

class Query {
  constructor(collection, filters = [], max = null) {
    this.collection = collection;
    this.filters = filters;
    this.max = max;
  }
  where(field, op, value) {
    if (op !== '==') throw new Error(`localStore: operador "${op}" não suportado (use '==').`);
    return new Query(this.collection, [...this.filters, [field, value]], this.max);
  }
  limit(n) { return new Query(this.collection, this.filters, n); }
  async get() {
    let ids = Object.keys(table(this.collection)).filter((id) => {
      const row = table(this.collection)[id];
      return this.filters.every(([f, v]) => row[f] === v);
    });
    if (this.max != null) ids = ids.slice(0, this.max);
    const docs = ids.map((id) => docSnapshot(this.collection, id));
    return { docs, empty: docs.length === 0, size: docs.length };
  }
}

class CollectionRef extends Query {
  doc(id) { return new DocRef(this.collection, id); }
}

const localDb = {
  isLocal: true,
  collection: (name) => new CollectionRef(name),
  batch() {
    const ops = [];
    return {
      set: (ref, v, o) => ops.push(() => ref.set(v, o)),
      update: (ref, v) => ops.push(() => ref.update(v)),
      delete: (ref) => ops.push(() => ref.delete()),
      commit: async () => { for (const op of ops) await op(); },
    };
  },
  // Uma transação por vez: no Node, um await entre o get e o set deixaria outra requisição entrar no meio.
  runTransaction(fn) {
    const exec = filaTx.then(async () => {
      const ops = [];
      const tx = {
        get: (ref) => ref.get(),
        set: (ref, v, o) => { ops.push(() => ref.set(v, o)); return tx; },
        update: (ref, v) => { ops.push(() => ref.update(v)); return tx; },
        delete: (ref) => { ops.push(() => ref.delete()); return tx; },
      };
      const r = await fn(tx);
      for (const op of ops) await op();
      return r;
    });
    filaTx = exec.catch(() => {});
    return exec;
  },
  // Usado pelo seed automático
  isEmpty: () => Object.keys(data).length === 0 || !data.usuarios || Object.keys(data.usuarios).length === 0,
  file: FILE,
};

module.exports = localDb;
