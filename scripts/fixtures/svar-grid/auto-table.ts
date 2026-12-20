import { mount } from 'svelte';
import './app.css';
import AutoTableConsumer from './AutoTableConsumer.svelte';
const target = document.getElementById('app');
if (!target) throw new Error('Missing fixture root');
mount(AutoTableConsumer, { target });
