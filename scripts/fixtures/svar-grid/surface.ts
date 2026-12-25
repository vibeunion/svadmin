import { mount } from 'svelte';
import './app.css';
import Surface from './Surface.svelte';
const target = document.getElementById('app');
if (!target) throw new Error('Missing fixture target');
mount(Surface, { target });
