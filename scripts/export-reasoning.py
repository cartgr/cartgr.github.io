"""Export only complete, frozen and scored Luna reasoning arms. Run on Slurm."""
import argparse,hashlib,json
from pathlib import Path
from datetime import datetime,timezone

parser=argparse.ArgumentParser()
parser.add_argument('--benchmark',type=Path,default=Path('/n/home11/cblair/preference-benchmark-llm'))
args=parser.parse_args()
site=Path(__file__).resolve().parents[1]
runs=args.benchmark/'runs/whole-study-v2/runs'
tasks=['matrix_completion','new_statement_prediction']

def read(p):return json.loads(p.read_text())
def pin(p):return {'run_file':str(p.relative_to(runs)),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}

out={'schema_version':1,'generated_at_utc':datetime.now(timezone.utc).isoformat(),'model':'GPT-5.6 Luna','condition':'calibrated-v1','axis':'Mean reasoning tokens per accepted request, separately for each task; retries excluded','aggregation':'Equal-study mean over 32 studies per task','comparison_note':'Low is historical and used a 4096-token reasoning allowance; medium and high use 24576. Effort, allowance and run date vary.','arms':[],'pending':[]}
base=read(runs/'luna-cal3/proposal/manifest.json')
base_entries={e['example_id']:e for e in base['entries']}
for effort,tag,proposal_tag in [('low','luna-cal3','luna-cal3'),('medium','luna-reasoning-medium-v1','luna-reasoning-medium-v1'),('high','luna-reasoning-high-resumed-v2','luna-reasoning-high-continuation2-v1-shard-00')]:
 root=runs/tag
 if not (root/'aggregate/index.json').exists():
  assert effort=='high','A completed low or medium score is missing'
  out['pending'].append({'effort':effort,'status':'awaiting_complete_score'});continue
 summary=read(root/'run/summary.json');agg=read(root/'aggregate/index.json');manifest=read(runs/proposal_tag/'proposal/manifest.json')
 assert summary['complete'] and summary['all_scopes_frozen_before_gold'] and summary['accepted']==summary['planned_calls']==2259
 assert len(summary['frozen_scopes'])==64 and sum(f['cells'] for f in summary['frozen_scopes'])==9421
 assert manifest['reasoning']['effort']==effort
 # High ran as the original batch plus two continuations; its merged record holds all 2259 requests actually scored.
 entries=read(root/'records/merged-predictions.json')['entries'] if effort=='high' else manifest['entries']
 assert len(entries)==2259 and {e['example_id'] for e in entries}==set(base_entries)
 for e in entries:
  original=base_entries[e['example_id']]
  for k in ['person_text_sha256','context','statement_ids','target_local_ids','classes']:
   assert e[k]==original[k],(tag,k)
 for f in summary['frozen_scopes']:
  for k in ['forecasts','freeze']:
   ref=f[k];assert hashlib.sha256(Path(ref['path']).read_bytes()).hexdigest()==ref['sha256']
 results={}
 for task in tasks:
  score=agg['table'][task+'|ALL|model'];assert score['studies']==32
  rows=[r for r in summary['requests'] if r['task']==task]
  assert rows and all(r['status']=='ok' and isinstance(r['usage']['reasoning_tokens'],int) for r in rows)
  results[task]={**{k:score[k] for k in ['studies','log_loss','accuracy','brier']},'accepted_requests':len(rows),'reasoning_tokens_per_request':sum(r['usage']['reasoning_tokens'] for r in rows)/len(rows)}
 assert sum(v['accepted_requests'] for v in results.values())==2259
 cost=summary['declared_tariff_cost_usd'] if effort=='high' else read(root/'run/execution.json')['declared_spend_usd']
 out['arms'].append({'effort':effort,'status':'complete','run':tag,'reasoning_allowance':manifest['reasoning']['output_tokens_per_request'],'cost_usd_including_retries':float(cost),'results':results,'provenance':{'summary':pin(root/'run/summary.json'),'aggregate':pin(root/'aggregate/index.json'),'manifest':pin(runs/proposal_tag/'proposal/manifest.json'),**({'merge':pin(root/'records/merge.json')} if effort=='high' else {})}})
p=site/'src/app/(leaderboard)/votebench/data/reasoning.json'
p.write_text(json.dumps(out,indent=2,sort_keys=True)+'\n')
print(json.dumps({'completed':[a['effort'] for a in out['arms']],'pending':out['pending'],'output':str(p)}))
