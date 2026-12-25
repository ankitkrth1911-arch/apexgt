import './index.css';
import { Game } from './game/game';

const root = document.getElementById('root');
if (root) new Game(root);
