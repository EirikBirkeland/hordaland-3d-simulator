function view(id,name,x,y,z,X,Y,Z){
 const degrees=180/Math.PI
 return {id,name,x,y,z,heading:Math.atan2(X-x,z-Z)*degrees,
  tilt:Math.atan2(Y-y,Math.hypot(X-x,Z-z))*degrees}
}
export const landmarks=[
 view('hosteland','Hosteland sentrum',-2158.35,38.65,-2784.37,-2139,40.5,-2793),
 view('duesund-busskur','Duesund · Busskur',344.5,5.25,111.2,350,4.96,108),
 view('duesund','Duesund ferjekai',347.3,5.6,143,334.5,1.5,161),
 view('kjekallevagen','Kjekallevågen bru',6515,60,11302,6435,12,11508),
 view('masfjordnes','Masfjordnes',166,23,834,92,7,922),
 view('masfjordnes-kai','Masfjordnes ferjekai',81,8,896,115,2.4,906),
 view('sandnes','Sandnes kyrkje',-12,19,923,26,17,969),
 view('sandnesbryggja','Sandnesbryggja',-167,10,885,-112,4,928),
 view('sandneskafeen','Sandneskaféen',-98.4,6,1013,-126,6,1009),
 view('kommunehuset','Masfjorden kommune',-86,10,1040,-106,9,1055),
 view('sandnes-gard','Sandnes gard',-94,7.7,1020,-57,14.5,1032),
 view('matre','Matre · E39',15634.8,8.98,-7281.4,15705,9.9,-7212),
 view('matre-skule','Matre · Skule og idrettsanlegg',15546,112,-6913,15305,4,-7129),
 view('matre-fossen','Matre · Fossane',15723,136,-7065,15891,129,-7008),
 view('matre-kraftverk','Matre kraftverk',15631,32,-7240,15695,11,-7287),
 view('matre-portaler','Matre · Kraftverksportalar',15710,12,-7213,15742,8,-7191),
 {...view('storevatnet','Storevatnet · Utsikt',15795,342,-3303,16419,342,-3670),aboveGround:1.7},
 view('storevatnet-vann','Storevatnet · Vassflata',15842,326.35,-3362,16419,346,-3670),
 {...view('storevatnet-island','Storevatnet · Island woodland',16434,330,-3588,16422,328.8,-3573),aboveGround:1.65,foot:true},
 {...view('storevatnet-snag','Storevatnet · Woodpecker',16421,337,-3587,16420,337,-3589),foot:true},
 {...view('storevatnet-dipper','Storevatnet · Dipper',15567.5,326.2,-3168,15566,325.2,-3166),foot:true},
 {...view('storevatnet-point','Storevatnet · Otter point',16417,330,-3524,16407,324.7,-3495),aboveGround:1.65,foot:true},
 {...view('storevatnet-dive','Storevatnet · Trout shallows',15803,322.7,-3332,15811,322.2,-3330),foot:true,dive:true},
 {...view('storevatnet-reef','Storevatnet · Island shelf',16409,323.3,-3491,16416,322.8,-3493),foot:true,dive:true},
 {...view('storevatnet-pike','Storevatnet · Gjedde',16409,323.3,-3491,16416,322.8,-3493),foot:true,dive:true},
 {...view('storevatnet-deer','Storevatnet · Deer clearing',16386,328.6,-3332,16384,327.15,-3346),aboveGround:1.55,foot:true},
 view('storevatnet-luft','Storevatnet · Panorama',15515,590,-3065,16280,325,-3660),
 {...view('romarheim','Romarheim · E39',18144.18,50,9286.99,18130,44,9050),aboveGround:9},
 view('hagelsund','Hagelsundbrua',-1560,91,29303,-1500,55,29560),
 view('nordhordland','Nordhordlandsbrua',-1955,74,32312,-1620,40,32100),
 view('bergen','Bergen · Bryggen',1109,8.5,45935,1152,7.3,45884),
 view('vaagen','Bergen · Vågen',958,87,46084,1155,13,45890),
 view('brekkestranda','Brekkestranda Fjordhotel',7803,25,-24025,7793,5,-24096),
 view('brekkestranda-sea','Brekkestranda · Sognefjorden',7801,11,-24176,7794,6,-24093)
]

export function atMasfjordnes({x,z}){
 return x> -340&&x<440&&z>715&&z<1280
}

export function localName(p){
 if((p.x-15612)**2+(p.z+7265)**2<460**2)return 'Matre'
 if((p.x-16150)**2+(p.z+3560)**2<900**2)return 'Storevatnet'
 if((p.x-18130)**2+(p.z-8750)**2<980**2)return 'Romarheim'
 if((p.x-1154)**2+(p.z-45886)**2<360**2)return 'Bergen · Bryggen'
 if((p.x+1480)**2+(p.z-29550)**2<310**2)return 'Hagelsundbrua'
 if((p.x+1970)**2+(p.z-31700)**2<865**2)return 'Nordhordlandsbrua'
 if(atMasfjordnes(p))return 'Masfjordnes'
 if((p.x-7780)**2+(p.z+24087)**2<320**2)return 'Brekkestranda'
}
