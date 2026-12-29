/**
 * Dates in the date pickers that career sites really use.
 *
 *   node --test specs/calendars.test.mjs
 *   ONLY=flatpickr node --test specs/calendars.test.mjs
 */
import { controlTests } from '../harness/control.mjs';
import { CALENDARS } from './calendars.data.mjs';

controlTests(CALENDARS);
