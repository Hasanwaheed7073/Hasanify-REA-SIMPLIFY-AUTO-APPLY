/**
 * Phone numbers in the boxes that career sites really use, with their flags and lists of countries.
 *
 *   node --test specs/phones.test.mjs
 *   ONLY=intl-tel node --test specs/phones.test.mjs
 */
import { controlTests } from '../harness/control.mjs';
import { PHONES } from './phones.data.mjs';

controlTests(PHONES);
