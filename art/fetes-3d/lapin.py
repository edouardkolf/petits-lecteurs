from sculpt import *
F='#d9a878'; FD='#b57f52'; B='#fff3e2'; R='#f7a6ae'
def lapin():
    b=Corps()
    b.o('bas',(0,.42,0)).o('torse',(0,.62,0),'bas').o('tete',(0,1.22,.08),'torse')
    for s,n in((-1,'G'),(1,'D')):
        b.o('or1'+n,(s*.180,1.77,-.02),'tete').o('or2'+n,(s*.205,2.06,-.02),'or1'+n).o('or3'+n,(s*.24,2.40,-.02),'or2'+n)
        b.o('br1'+n,(s*.27,.98,.07),'torse').o('br2'+n,(s*.51,.94,.12),'br1'+n)
        b.o('ja'+n,(s*.26,.36,.06),'bas').o('pi'+n,(s*.30,.12,.18),'ja'+n)
    b.o('queue',(0,.42,-.42),'bas')
    b.add(ell((0,.52,-.02),(.46,.44,.42)),F,'bas',.1).add(ell((0,.84,.02),(.35,.36,.32)),F,'torse',.22)
    # tête ronde, joues pleines, museau court
    b.add(ell((0,1.44,.10),(.52,.45,.45)),F,'tete',.10).add(ell((-.24,1.32,.24),(.22,.19,.20)),F,'tete',.14).add(ell((.24,1.32,.24),(.22,.19,.20)),F,'tete',.14)
    b.add(ell((-.085,1.315,.475),(.125,.10,.105)),B,'tete',.05).add(ell((.085,1.315,.475),(.125,.10,.105)),B,'tete',.05).add(ell((0,1.215,.44),(.085,.06,.08)),B,'tete',.05)
    for s,n in((-1,'G'),(1,'D')):
        T=rot(0,s*-14,s*-6); ax=T@np.array([0,1,0]); o0=np.array([s*.175,1.72,-.02])
        ch=(o0,ax,[('tete',-.06),('or1'+n,.08),('or2'+n,.42),('or3'+n,.80)])
        b.add(ell(o0+ax*.52,(.150,.56,.100),T),F,'or2'+n,.09,serie=ch).add(ell(o0+ax*.12,(.115,.24,.085),T),F,'or1'+n,.09,serie=ch)
        b.add(ell(o0+ax*.55+np.array([0,0,.115]),(.078,.42,.060),T),R,'or2'+n,.09,'s').add(ell(o0+ax*.55+np.array([0,0,.09]),(.094,.46,.10),T),R,'or2'+n,op='p',kc=.03)
        br=(np.array([s*.24,.98,.06]),np.array([s*1.,-.10,.20]),[('torse',.0),('br1'+n,.10),('br1'+n,.24),('br2'+n,.36)])
        b.add(cap((s*.24,.98,.06),(s*.50,.94,.12),.135,.112),F,'br1'+n,.10,serie=br).add(cap((s*.50,.94,.12),(s*.72,.93,.17),.108,.112),F,'br2'+n,.04,serie=br).add(ell((s*.76,.93,.18),(.122,.112,.115)),B,'br2'+n,.05)
        b.add(ell((s*.30,.36,.04),(.25,.29,.33)),F,'ja'+n,.12).add(ell((s*.30,.105,.30),(.165,.105,.31),rot(0,s*12,0)),B,'pi'+n,.05)
        b.add(ell((s*.30,.10,.615),(.05,.05,.05)),R,'pi'+n,op='p') if 0 else None
        b.add(ell((s*.33,1.29,.44),(.085,.06,.08)),'#ff9c94','tete',op='p',kc=.10)
    b.add(ell((0,.44,-.46),(.18,.17,.17)),B,'queue',.05)
    for i in range(9):
        a=i/9*6.283; b.add(ell((.11*np.cos(a),.44+.10*np.sin(a),-.54),(.085,.085,.085)),B,'queue',.03)
    # bouche ouverte, creusée
    b.add(ell((0,1.225,.55),(.075,.05,.10)),'#7a2b2f','tete',.02,'s').add(ell((0,1.225,.53),(.085,.055,.10)),'#8a3036','tete',op='p',kc=.015)
    b.add(ell((0,.66,.36),(.25,.42,.20)),B,'torse',op='p',kc=.07)
    # toupet
    for x,y,z,r in((0,1.83,.14,.09),(-.07,1.82,.16,.07),(.07,1.81,.15,.07)): b.add(ell((x,y,z),(r,r*1.25,r)),F,'tete',.05)
    return b
if __name__=='__main__':
    b=lapin(); M=b.maille(.029); ecrit('lapin.json',b,M)
