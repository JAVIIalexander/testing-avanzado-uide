import json, matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np
plt.rcParams.update({'font.family':'serif','font.serif':['Times New Roman','DejaVu Serif'],'font.size':9,'axes.spines.top':False,'axes.spines.right':False})
M=json.load(open('reports/mutacion.json')); C=json.load(open('reports/combinatorio.json')); R=json.load(open('reports/confiabilidad.json')); V=json.load(open('reports/comparativa.json'))
vino='#7a1f45'; oro='#c9951a'; azul='#2b6cb0'
fig,ax=plt.subplots(1,2,figsize=(7.4,2.9))
nombres={'Conjunto inicial (4 pruebas)':'Inicial (4)','Unitarias (14)':'Unitarias (14)','+ Property-based (7)':'+ Propiedades','+ Contratos (4)':'+ Contratos','+ Integración (4)':'+ Integración','Batería completa (+73 generadas)':'Completa (102)','Solo property-based':'Solo propiedades'}
ps=[p for p in M['puntajes'] if p['conjunto'] in nombres]; x=np.arange(len(ps))
ax[0].bar(x,[p['puntaje'] for p in ps],color=vino,width=.6,label='Puntaje de mutación'); ax[0].plot(x,[p['ramas'] for p in ps],'o-',color=oro,label='Cobertura de ramas')
ax[0].set_xticks(x); ax[0].set_xticklabels([nombres[p['conjunto']] for p in ps],rotation=30,ha='right'); ax[0].set_ylim(0,108); ax[0].set_ylabel('%'); ax[0].legend(loc='lower right',fontsize=7,frameon=False); ax[0].set_title('(a) Mutación y cobertura por conjunto',fontsize=9)
pts=M['puntos']; rng=np.random.default_rng(1)
ax[1].scatter(np.array([p['ramas'] for p in pts])+rng.normal(0,1.2,len(pts)),np.array([p['defectos'] for p in pts])+rng.normal(0,1.2,len(pts)),s=9,alpha=.3,color=vino)
rg=M['correlacion']['regresion']; xs=np.array([0,100]); ax[1].plot(xs,np.minimum(100,rg['intercepto']+rg['pendiente']*xs),color=oro,lw=2)
ax[1].set_xlabel('Cobertura de ramas (%)'); ax[1].set_ylabel('Mutantes detectados (%)'); ax[1].set_title(f"(b) Cobertura vs. defectos (r = {M['correlacion']['pearsonRamas']['r']:.2f}, n = {M['correlacion']['n']})",fontsize=9)
plt.tight_layout(); plt.savefig('informe/fig1.png',dpi=220); plt.close()
fig,ax=plt.subplots(1,2,figsize=(7.4,2.9)); o=C['ordenes']; nm=list(o.keys()); cortos=['Original','Aleatorio','Riesgo','Modelo','Híbrido']; w=.38; x=np.arange(len(nm))
ax[0].bar(x-w/2,[o[n][0]['apfd'] for n in nm],w,color=vino,label='v5'); ax[0].bar(x+w/2,[o[n][1]['apfd'] for n in nm],w,color=oro,label='v6')
ax[0].set_ylim(0.6,1); ax[0].set_xticks(x); ax[0].set_xticklabels(cortos,rotation=20,ha='right'); ax[0].set_ylabel('APFD'); ax[0].legend(frameon=False,fontsize=7,loc='lower right'); ax[0].set_title('(a) Priorización de casos (APFD)',fontsize=9)
m=[a for a in R['modulos'] if a['modulo']=='checkout-pago'][0]; t=m['curva']['t']
ax[1].plot(t,m['curva']['y'],color=vino,lw=2,label='Observado'); ax[1].plot(t,m['curva']['ajusteGO'],'--',color=oro,label='Goel-Okumoto'); ax[1].plot(t,m['curva']['ajusteMO'],':',color=azul,lw=2,label='Musa-Okumoto')
ax[1].set_xlabel('Ejecuciones acumuladas'); ax[1].set_ylabel('Defectos acumulados'); ax[1].legend(frameon=False,fontsize=7,loc='lower right'); ax[1].set_title('(b) Crecimiento de confiabilidad (checkout-pago)',fontsize=9)
plt.tight_layout(); plt.savefig('informe/fig2.png',dpi=220); plt.close()
fig,ax=plt.subplots(1,2,figsize=(7.4,2.7)); mu=V['muestraROI']
for k,c,l in [('c',vino,'Codeless'),('t',oro,'Tradicional'),('h',azul,'Híbrido')]: ax[0].hist([a[k] for a in mu],bins=25,alpha=.55,color=c,label=l)
ax[0].set_xlabel('Beneficio neto a 6 meses (USD)'); ax[0].set_ylabel('Frecuencia'); ax[0].legend(frameon=False,fontsize=7); ax[0].set_title('(a) Distribución Monte Carlo',fontsize=9); ax[0].tick_params(axis='x',labelsize=7)
s=sorted(V['sensibilidad'],key=lambda a:abs(a['spearmanROICodeless'])); y=np.arange(len(s))
ax[1].barh(y-.2,[a['spearmanROICodeless'] for a in s],.4,color=vino,label='Codeless'); ax[1].barh(y+.2,[a['spearmanROIHibrido'] for a in s],.4,color=azul,label='Híbrido')
ax[1].set_yticks(y); ax[1].set_yticklabels([a['parametro'] for a in s],fontsize=7); ax[1].axvline(0,color='#888',lw=.6); ax[1].set_xlabel('Spearman con el beneficio neto'); ax[1].legend(frameon=False,fontsize=7); ax[1].set_title('(b) Sensibilidad',fontsize=9)
plt.tight_layout(); plt.savefig('informe/fig3.png',dpi=220); plt.close(); print('figuras ok')
