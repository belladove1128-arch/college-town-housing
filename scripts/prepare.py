import csv,json,datetime,statistics
from collections import defaultdict
areas=defaultdict(list)
sales=[]
date=datetime.date.fromisoformat
with open('data/college_town_home_sales.csv') as f:
 for r in csv.DictReader(f):
    u=r['university']
    areas[u].append((float(r['longitude']),float(r['latitude'])))
    a,b=r['list_date'],r['contract_date']
    sales.append([r['city']+', '+r['state'],u,int(r['sale_price']),int(r['beds']),float(r['miles_to_campus']),r['sale_date'],(date(b)-date(a)).days if a and b else None,float(r['tax_annual_amount'] or 0) or None,{'':'Unknown','1':'Yes','0':'No'}[r['has_basement']]])
centers={k:list(map(statistics.median,zip(*v))) for k,v in areas.items()}
with open('sales.js','w') as f:
 f.write('const centers='+json.dumps(centers)+', sales='+json.dumps(sales,separators=(',',':'))+';')

