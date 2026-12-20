import { mount } from 'svelte';
import './preview.css';
import './scroll.css';
import './motion.css';
import Preview from './Preview.svelte';

const target = document.getElementById('app');
if (!target) throw new Error('Missing preview root');
mount(Preview, { target });
