import { mount } from 'svelte';
import './app.css';
import Horizon9BrowserHost from './Horizon9BrowserHost.svelte';

const target = document.querySelector('#app');
if (!target) throw new Error('Missing #app root');

mount(Horizon9BrowserHost, { target });
