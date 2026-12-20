import { mount } from 'svelte';
import './app.css';
import BareApp from './BareApp.svelte';

const target = document.getElementById('app');
if (!target) throw new Error('Missing app target');
mount(BareApp, { target });
