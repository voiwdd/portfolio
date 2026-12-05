import '@fontsource-variable/geist';
import '@fontsource/ibm-plex-mono/latin-500.css';
import './styles.css';
import { mountAppearance, mountCatalogEffects, mountRepositoryStars, playPageEntrance } from './appearance';
import { mountCatalog } from './catalog';
import { mountCatalogTrain } from './catalog-train';
import { mountHeroField } from './hero-field';
import profile from './content/profile.json';

document.querySelector('.intro')!.textContent = profile.bio;
mountAppearance();
mountRepositoryStars();
mountCatalog();
mountCatalogEffects();
mountCatalogTrain();
mountHeroField();
playPageEntrance();

void import('./cube-controls').then(({ mountCubeControls }) => mountCubeControls());
