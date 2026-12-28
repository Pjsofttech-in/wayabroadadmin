const LEGACY_TODO_STORAGE_KEY = 'abroadInquiryTodos';
const LEGACY_TODO_OWNER_KEY = `${LEGACY_TODO_STORAGE_KEY}:migration-owner`;

export const todoStorageKeyForEmail = (email) => {
  const identity = String(email || '').trim().toLowerCase();
  return identity
    ? `${LEGACY_TODO_STORAGE_KEY}:user:${encodeURIComponent(identity)}`
    : null;
};

const parseTodos = (savedTodos) => {
  try {
    const todos = JSON.parse(savedTodos);
    if (!Array.isArray(todos) || todos.some((todo) =>
      !todo || typeof todo !== 'object' || todo.id == null || typeof todo.text !== 'string'
    )) {
      return {
        todos: [],
        error: 'Saved tasks have an invalid format. They were left untouched; task editing is disabled to prevent data loss.'
      };
    }

    return { todos, error: '' };
  } catch {
    return {
      todos: [],
      error: 'Saved tasks could not be read. The stored data was left untouched; task editing is disabled to prevent data loss.'
    };
  }
};

export const loadSavedTodos = (email, storage) => {
  const identity = String(email || '').trim().toLowerCase();
  const storageKey = todoStorageKeyForEmail(identity);
  if (!storageKey) {
    return { todos: [], error: 'Could not identify the signed-in user. Tasks are unavailable.' };
  }

  try {
    const storageApi = storage || globalThis.localStorage;
    const savedTodos = storageApi.getItem(storageKey);
    if (savedTodos !== null) return parseTodos(savedTodos);

    const legacyTodos = storageApi.getItem(LEGACY_TODO_STORAGE_KEY);
    if (legacyTodos === null) return { todos: [], error: '' };

    const migrationOwner = storageApi.getItem(LEGACY_TODO_OWNER_KEY);
    if (migrationOwner && migrationOwner !== identity) {
      return { todos: [], error: '' };
    }

    const migratedTodos = parseTodos(legacyTodos);
    if (migratedTodos.error) return migratedTodos;

    storageApi.setItem(storageKey, JSON.stringify(migratedTodos.todos));
    if (!migrationOwner) {
      storageApi.setItem(LEGACY_TODO_OWNER_KEY, identity);
    }
    return migratedTodos;
  } catch {
    return {
      todos: [],
      error: 'Saved tasks could not be read or migrated. The stored data was left untouched; task editing is disabled to prevent data loss.'
    };
  }
};
