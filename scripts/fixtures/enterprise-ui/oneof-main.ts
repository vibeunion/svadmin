import { mount } from 'svelte';
import './app.css';
import SchemaOneOfFixture from './SchemaOneOfFixture.svelte';
const target = document.getElementById('app');
if (!target) throw new Error('Missing fixture mount target');
mount(SchemaOneOfFixture, { target });
