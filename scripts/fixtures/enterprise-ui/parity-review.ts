import { mount } from 'svelte';
import './app.css';
import '@svadmin/ai-elements/ai.css';
import ParityReviewFixture from './ParityReviewFixture.svelte';

const target = document.getElementById('app');
if (!target) throw new Error('Missing parity fixture mount target');
mount(ParityReviewFixture, { target });
