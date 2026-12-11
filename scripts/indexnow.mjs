// Invoked automatically by release activation; ordinary builds never POST.
import {ensureIndexNowBaseline,submitIndexNowChanges} from './indexnow-core.mjs';
if(process.argv.includes('--baseline'))await ensureIndexNowBaseline();
else if(process.argv.includes('--submit'))await submitIndexNowChanges();
else console.log('Dry run. Release activation automatically notifies changed URLs. Use --submit to retry a failed notification; --baseline initializes existing production without a backfill.');
