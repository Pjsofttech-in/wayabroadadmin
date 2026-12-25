import React, { useState, useEffect } from 'react';
import {
  Alert, Box, Typography, Paper, List, ListItem, ListItemText, ListItemSecondaryAction,
  IconButton, TextField, Button, Checkbox, Chip, Divider, FormControl,
  InputLabel, Select, MenuItem
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  Clear as ClearIcon,
  PriorityHigh as PriorityHighIcon,
  Flag as FlagIcon,
  LowPriority as LowPriorityIcon
} from '@mui/icons-material';

// Priority options
const priorities = [
  { value: 'high', label: 'High', color: 'error' },
  { value: 'medium', label: 'Medium', color: 'warning' },
  { value: 'low', label: 'Low', color: 'info' },
];

const TODO_STORAGE_KEY = 'abroadInquiryTodos';

const loadSavedTodos = () => {
  try {
    const savedTodos = localStorage.getItem(TODO_STORAGE_KEY);
    if (savedTodos === null) return { todos: [], error: '' };

    const parsedTodos = JSON.parse(savedTodos);
    if (!Array.isArray(parsedTodos) || parsedTodos.some((todo) =>
      !todo || typeof todo !== 'object' || todo.id == null || typeof todo.text !== 'string'
    )) {
      return {
        todos: [],
        error: 'Saved tasks have an invalid format. They were left untouched; task editing is disabled to prevent data loss.'
      };
    }

    return { todos: parsedTodos, error: '' };
  } catch {
    return {
      todos: [],
      error: 'Saved tasks could not be read. The stored data was left untouched; task editing is disabled to prevent data loss.'
    };
  }
};

const AbroadInquiryTodo = () => {
  const [storedTasks] = useState(loadSavedTodos);
  const [todos, setTodos] = useState(storedTasks.todos);
  const [storageError, setStorageError] = useState(storedTasks.error);
  const [inputText, setInputText] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [editPriority, setEditPriority] = useState('medium');
  const [editDueDate, setEditDueDate] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [filter, setFilter] = useState('all');

  // Save todos to localStorage
  useEffect(() => {
    if (storageError) return;

    try {
      localStorage.setItem(TODO_STORAGE_KEY, JSON.stringify(todos));
    } catch {
      setStorageError('Tasks could not be saved to this browser. Changes may not persist.');
    }
  }, [todos, storageError]);

  // Filter todos
  const filteredTodos = todos.filter(todo => {
    if (filter === 'all') return true;
    if (filter === 'active') return !todo.completed;
    if (filter === 'completed') return todo.completed;
    if (filter === 'high') return todo.priority === 'high' && !todo.completed;
    return true;
  });

  // Add new todo
  const addTodo = () => {
    if (storageError || !inputText.trim()) return;
    
    const newTodo = {
      id: Date.now(),
      text: inputText,
      completed: false,
      priority: priority || 'medium',
      dueDate: dueDate || null,
      createdAt: new Date().toISOString()
    };

    setTodos((currentTodos) => [newTodo, ...currentTodos]);
    setInputText('');
    setPriority('medium');
    setDueDate('');
  };

  // Toggle todo completion
  const toggleTodo = (id) => {
    if (storageError) return;
    setTodos((currentTodos) => currentTodos.map((todo) =>
      todo.id === id ? { ...todo, completed: !todo.completed } : todo
    ));
  };

  // Start editing
  const startEditing = (todo) => {
    setEditingId(todo.id);
    setEditText(todo.text);
    setEditPriority(todo.priority || 'medium');
    setEditDueDate(todo.dueDate || '');
  };

  // Save edit
  const saveEdit = (id) => {
    if (storageError || !editText.trim()) return;
    
    setTodos((currentTodos) => currentTodos.map(todo =>
      todo.id === id
        ? { ...todo, text: editText, priority: editPriority, dueDate: editDueDate || null }
        : todo
    ));
    
    setEditingId(null);
    setEditText('');
  };

  // Delete todo
  const deleteTodo = (id) => {
    if (!storageError) {
      setTodos((currentTodos) => currentTodos.filter((todo) => todo.id !== id));
    }
  };

  // Clear completed
  const clearCompleted = () => {
    if (!storageError) {
      setTodos((currentTodos) => currentTodos.filter((todo) => !todo.completed));
    }
  };

  // Get priority icon
  const getPriorityIcon = (priority) => {
    switch (priority) {
      case 'high': return <PriorityHighIcon color="error" fontSize="small" />;
      case 'medium': return <FlagIcon color="warning" fontSize="small" />;
      case 'low': return <LowPriorityIcon color="info" fontSize="small" />;
      default: return null;
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Paper elevation={3} sx={{ p: 3, mb: 3, position: 'relative' }}>
        <Box sx={{
          position: 'absolute',
          top: 16,
          right: 16,
          bgcolor: 'warning.light',
          color: 'warning.contrastText',
          px: 1.5,
          py: 0.5,
          borderRadius: 1,
          fontSize: '0.75rem',
          fontWeight: 'bold',
          zIndex: 1
        }}>
          UNDER MAINTENANCE
        </Box>
        <Typography variant="h4" component="h1" gutterBottom sx={{ mb: 3 }}>
          <FlagIcon color="primary" sx={{ mr: 1, verticalAlign: 'middle' }} />
          To Do List
        </Typography>
        {storageError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {storageError}
          </Alert>
        )}
        
        {/* Add Todo Form */}
        <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
          <TextField
            fullWidth
            variant="outlined"
            placeholder="Add a new task..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && addTodo()}
            disabled={Boolean(storageError)}
          />
          <FormControl sx={{ minWidth: 120 }}>
            <InputLabel>Priority</InputLabel>
            <Select
              value={priority}
              label="Priority"
              onChange={(e) => setPriority(e.target.value)}
              disabled={Boolean(storageError)}
            >
              {priorities.map((p) => (
                <MenuItem key={p.value} value={p.value}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {getPriorityIcon(p.value)}
                    {p.label}
                  </Box>
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            onClick={addTodo}
            disabled={Boolean(storageError) || !inputText.trim()}
          >
            Add
          </Button>
        </Box>

        {/* Filters */}
        <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
          <Chip
            label="All"
            onClick={() => setFilter('all')}
            color={filter === 'all' ? 'primary' : 'default'}
            variant={filter === 'all' ? 'filled' : 'outlined'}
          />
          <Chip
            label="Active"
            onClick={() => setFilter('active')}
            color={filter === 'active' ? 'primary' : 'default'}
            variant={filter === 'active' ? 'filled' : 'outlined'}
          />
          <Chip
            label="High Priority"
            onClick={() => setFilter('high')}
            color={filter === 'high' ? 'error' : 'default'}
            variant={filter === 'high' ? 'filled' : 'outlined'}
          />
          <Box sx={{ flexGrow: 1 }} />
          <Button
            size="small"
            onClick={clearCompleted}
            disabled={Boolean(storageError) || !todos.some(todo => todo.completed)}
            startIcon={<ClearIcon />}
          >
            Clear Completed
          </Button>
        </Box>

        {/* Todo List */}
        <List>
          {filteredTodos.length === 0 && (
            <ListItem>
              <ListItemText primary={storageError ? 'Tasks are unavailable until the saved data can be read.' : 'No tasks yet.'} />
            </ListItem>
          )}
          {filteredTodos.map((todo) => (
            <React.Fragment key={todo.id}>
              <ListItem
                sx={{
                  bgcolor: todo.completed ? 'action.hover' : 'background.paper',
                  mb: 1,
                  borderRadius: 1,
                }}
              >
                <Checkbox
                  checked={todo.completed}
                  onChange={() => toggleTodo(todo.id)}
                  color="primary"
                  disabled={Boolean(storageError)}
                />
                {editingId === todo.id ? (
                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexGrow: 1, flexWrap: 'wrap' }}>
                    <TextField
                      size="small"
                      label="Task"
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                    />
                    <FormControl size="small" sx={{ minWidth: 120 }}>
                      <InputLabel>Priority</InputLabel>
                      <Select
                        value={editPriority}
                        label="Priority"
                        onChange={(e) => setEditPriority(e.target.value)}
                      >
                        {priorities.map((p) => <MenuItem key={p.value} value={p.value}>{p.label}</MenuItem>)}
                      </Select>
                    </FormControl>
                    <TextField
                      size="small"
                      type="date"
                      label="Due date"
                      value={editDueDate}
                      onChange={(e) => setEditDueDate(e.target.value)}
                      InputLabelProps={{ shrink: true }}
                    />
                    <Button size="small" onClick={() => saveEdit(todo.id)} disabled={!editText.trim()}>Save</Button>
                    <Button size="small" onClick={() => setEditingId(null)}>Cancel</Button>
                  </Box>
                ) : (
                  <>
                    <ListItemText
                      primary={
                        <Typography
                          variant="body1"
                          sx={{
                            textDecoration: todo.completed ? 'line-through' : 'none',
                            color: todo.completed ? 'text.secondary' : 'text.primary',
                          }}
                        >
                          {todo.text}
                        </Typography>
                      }
                      secondary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                          {getPriorityIcon(todo.priority)}
                          {todo.dueDate && (
                            <Typography variant="caption" color="text.secondary">
                              Due: {new Date(todo.dueDate).toLocaleDateString()}
                            </Typography>
                          )}
                        </Box>
                      }
                      sx={{ ml: 1 }}
                    />
                    <ListItemSecondaryAction>
                      <IconButton edge="end" onClick={() => startEditing(todo)} disabled={Boolean(storageError)}>
                        <EditIcon />
                      </IconButton>
                      <IconButton edge="end" onClick={() => deleteTodo(todo.id)} disabled={Boolean(storageError)}>
                        <DeleteIcon />
                      </IconButton>
                    </ListItemSecondaryAction>
                  </>
                )}
              </ListItem>
              <Divider component="li" />
            </React.Fragment>
          ))}
        </List>
      </Paper>
    </Box>
  );
};

export default AbroadInquiryTodo;
