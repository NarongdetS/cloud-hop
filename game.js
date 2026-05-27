// ====================================================================
// Cloud Hop — Phaser 3  |  textures @ 2× for crisp HiDPI display
// ====================================================================

const GAME_W = 400;
const GAME_H = 640;

// All textures drawn at 2× logical size, displayed at scale 0.5
// so they render at native pixel density on any screen
const TEX = 2;

const COLORS = {
  cloudNormal: 0xFFFFFF,
  cloudBouncy: 0xFFB6D9,
  cloudVanish: 0xCDE9FF,
  catBody:  0xFFB347,
  catBelly: 0xFFF1DD,
  catNose:  0xFF8FA3,
  heart:    0xFF6B8E,
  outline:  0x3A2810,
};

const ZONE_DATA = [
  { top:[0xB5,0xE0,0xF5], bot:[0xF8,0xD8,0xE8], label:'🌿 Meadow',     deco:'meadow' },
  { top:[0xA8,0xE8,0xFC], bot:[0xFF,0xF5,0xC0], label:'🌤 Sky Garden',  deco:'sky'    },
  { top:[0x88,0xAA,0xD4], bot:[0xD0,0xC0,0xF8], label:'🌪 Wind Drift',  deco:'wind'   },
  { top:[0xF0,0xA8,0xD8], bot:[0xFF,0xD4,0xFF], label:'🌸 Candy Cloud', deco:'candy'  },
  { top:[0x18,0x10,0x38], bot:[0x48,0x18,0x78], label:'⭐ Star Realm',  deco:'stars'  },
];
const ZONE_THRESHOLDS = [0, 50, 120, 250, 400];

// ====================================================================
// AudioManager (unchanged from previous version)
// ====================================================================
class AudioManager {
  constructor() {
    this.ctx=null; this.masterGain=null; this.muted=false;
    this.bgmPlaying=false; this.bgmScheduler=null;
    this.nextNoteTime=0; this.noteIndex=0; this.bgmBPM=110;
    this.melody=[392,494,587,659,784,659,587,494,392,440,587,784,659,587,440,392];
    this.bassNotes=[196,196,294,294];
  }
  init(){if(this.ctx)return;try{this.ctx=new(window.AudioContext||window.webkitAudioContext)();this.masterGain=this.ctx.createGain();this.masterGain.gain.value=0.28;this.masterGain.connect(this.ctx.destination);}catch(e){}}
  resume(){if(this.ctx&&this.ctx.state==='suspended')this.ctx.resume();}
  setMuted(m){this.muted=m;if(this.masterGain)this.masterGain.gain.value=m?0:0.28;}
  _g(){const g=this.ctx.createGain();g.connect(this.masterGain);return g;}
  _pluck(type,freq,t,dur,vol){if(!this.ctx)return;const g=this._g();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+0.008);g.gain.exponentialRampToValueAtTime(0.001,t+dur);const o=this.ctx.createOscillator();o.type=type;o.frequency.value=freq;o.connect(g);o.start(t);o.stop(t+dur+0.01);}
  playJump(type='normal'){if(!this.ctx)return;const now=this.ctx.currentTime;if(type==='bouncy'){const g=this._g();const o=this.ctx.createOscillator();o.type='sine';o.frequency.setValueAtTime(160,now);o.frequency.exponentialRampToValueAtTime(1400,now+0.28);o.connect(g);g.gain.setValueAtTime(0.45,now);g.gain.exponentialRampToValueAtTime(0.001,now+0.45);o.start(now);o.stop(now+0.46);this._pluck('triangle',2800,now+0.02,0.14,0.18);}else if(type==='vanish'){const g=this._g();const o=this.ctx.createOscillator();o.type='sine';o.frequency.setValueAtTime(700,now);o.frequency.exponentialRampToValueAtTime(2200,now+0.18);o.connect(g);g.gain.setValueAtTime(0.32,now);g.gain.exponentialRampToValueAtTime(0.001,now+0.25);o.start(now);o.stop(now+0.26);this._pluck('sine',3500,now+0.06,0.12,0.12);}else{const g=this._g();const o=this.ctx.createOscillator();o.type='sine';o.frequency.setValueAtTime(230,now);o.frequency.exponentialRampToValueAtTime(920,now+0.22);o.connect(g);g.gain.setValueAtTime(0.35,now);g.gain.exponentialRampToValueAtTime(0.001,now+0.38);o.start(now);o.stop(now+0.39);this._pluck('triangle',1760,now,0.07,0.18);}}
  playLoseLife(){if(!this.ctx)return;const now=this.ctx.currentTime;[520,420,320].forEach((f,i)=>{const g=this._g();const o=this.ctx.createOscillator();o.type='sawtooth';o.frequency.value=f;o.connect(g);g.gain.setValueAtTime(0.22,now+i*0.12);g.gain.exponentialRampToValueAtTime(0.001,now+i*0.12+0.18);o.start(now+i*0.12);o.stop(now+i*0.12+0.19);});this._pluck('sine',80,now,0.35,0.35);}
  playGameOver(){if(!this.ctx)return;const now=this.ctx.currentTime;[440,370,294,220,196].forEach((f,i)=>{const t=now+i*0.2;const g=this._g();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.3,t+0.04);g.gain.exponentialRampToValueAtTime(0.001,t+0.28);const o=this.ctx.createOscillator();o.type='sawtooth';o.frequency.value=f;o.connect(g);o.start(t);o.stop(t+0.29);this._pluck('triangle',f*2,t+0.02,0.18,0.1);});}
  playNewBest(){if(!this.ctx)return;const now=this.ctx.currentTime;[523,659,784,1047].forEach((f,i)=>this._pluck('triangle',f,now+i*0.14,0.32,0.3));for(let j=0;j<8;j++)this._pluck('sine',1200+j*280,now+0.6+j*0.055,0.14,0.1);}
  playZoneUp(){if(!this.ctx)return;const now=this.ctx.currentTime;[523,659,784].forEach((f,i)=>this._pluck('triangle',f,now+i*0.06,0.4,0.2));}
  startBGM(bpm=110){if(!this.ctx||this.bgmPlaying)return;this.bgmBPM=bpm;this.bgmPlaying=true;this.nextNoteTime=this.ctx.currentTime+0.1;this.noteIndex=0;this._sched();}
  stopBGM(){this.bgmPlaying=false;if(this.bgmScheduler){clearTimeout(this.bgmScheduler);this.bgmScheduler=null;}}
  setBGMTempo(bpm){this.bgmBPM=Phaser.Math.Clamp(bpm,100,148);}
  _sched(){if(!this.bgmPlaying||!this.ctx)return;while(this.nextNoteTime<this.ctx.currentTime+0.12){this._note(this.nextNoteTime,this.noteIndex);this.nextNoteTime+=(60/this.bgmBPM)*0.5;this.noteIndex=(this.noteIndex+1)%this.melody.length;}this.bgmScheduler=setTimeout(()=>this._sched(),40);}
  _note(t,idx){const freq=this.melody[idx];const dur=(60/this.bgmBPM)*0.38;const mg=this._g();mg.gain.setValueAtTime(0,t);mg.gain.linearRampToValueAtTime(0.1,t+0.009);mg.gain.exponentialRampToValueAtTime(0.001,t+dur);const mo=this.ctx.createOscillator();mo.type='triangle';mo.frequency.value=freq;mo.connect(mg);mo.start(t);mo.stop(t+dur+0.01);this._pluck('sine',freq*2,t,dur*0.6,0.04);if(idx%4===0){const bf=this.bassNotes[(idx/4)%this.bassNotes.length];this._pluck('sine',bf,t,(60/this.bgmBPM)*0.9,0.07);}if(idx%8===0){const kg=this._g();const ko=this.ctx.createOscillator();ko.type='sine';ko.frequency.setValueAtTime(180,t);ko.frequency.exponentialRampToValueAtTime(40,t+0.12);ko.connect(kg);kg.gain.setValueAtTime(0.12,t);kg.gain.exponentialRampToValueAtTime(0.001,t+0.14);ko.start(t);ko.stop(t+0.15);}if(idx%2===1){try{const buf=this.ctx.createBuffer(1,Math.floor(this.ctx.sampleRate*0.03),this.ctx.sampleRate);const d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*0.5;const src=this.ctx.createBufferSource();src.buffer=buf;const hf=this.ctx.createBiquadFilter();hf.type='highpass';hf.frequency.value=8000;const hg=this._g();src.connect(hf);hf.connect(hg);hg.gain.setValueAtTime(0.04,t);hg.gain.exponentialRampToValueAtTime(0.001,t+0.03);src.start(t);src.stop(t+0.04);}catch(e){}}}
}
const audio = new AudioManager();

// ====================================================================
// Boot Scene — all textures at 2× (displayed at scale 0.5)
// ====================================================================
class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  create() {
    audio.init();
    this._makeCat();
    this._makeClouds();
    this._makeHeart();
    this._makeParticle();
    this._makeMuteBtns();
    this.scene.start('Menu');
  }

  _makeCat() {
    const g = this.add.graphics();
    // 2× logical canvas size (displays at half)
    const W = 56 * TEX, H = 52 * TEX;  // 112 × 104
    const cx = W / 2, cy = H / 2;       //  56 ,  52

    // Helper: outline trick — draw slightly larger shape in outline color first
    const ol = (draw) => { g.fillStyle(COLORS.outline, 0.3); draw(4); };

    // Drop shadow
    g.fillStyle(0x000000, 0.1);
    g.fillEllipse(cx, H - 8, 74, 14);

    // Tail (behind body)
    g.fillStyle(COLORS.outline, 0.3); g.fillEllipse(cx+38, cy+8, 22, 32);
    g.fillStyle(COLORS.catBody, 1);   g.fillEllipse(cx+36, cy+8, 16, 28);
    // tail stripe
    g.fillStyle(0xE89030, 0.4);
    g.fillEllipse(cx+37, cy+2, 8, 6);
    g.fillEllipse(cx+35, cy+14, 6, 5);

    // Body outline + fill
    g.fillStyle(COLORS.outline, 0.3); g.fillEllipse(cx, cy+12, 82, 68);
    g.fillStyle(COLORS.catBody, 1);   g.fillEllipse(cx, cy+12, 76, 64);

    // Belly
    g.fillStyle(COLORS.catBelly, 1);
    g.fillEllipse(cx, cy+24, 44, 36);

    // Head outline + fill
    g.fillStyle(COLORS.outline, 0.3); g.fillCircle(cx, cy-8, 40);
    g.fillStyle(COLORS.catBody, 1);   g.fillCircle(cx, cy-8, 36);

    // Ears (outline triangle → ear triangle → inner ear)
    const earL = [[cx-28,cy-28],[cx-8,cy-46],[cx-8,cy-18]];
    const earR = [[cx+28,cy-28],[cx+8,cy-46],[cx+8,cy-18]];
    g.fillStyle(COLORS.outline, 0.3);
    g.fillTriangle(earL[0][0]-2,earL[0][1]+2, earL[1][0],earL[1][1]-2, earL[2][0]-2,earL[2][1]-2);
    g.fillTriangle(earR[0][0]+2,earR[0][1]+2, earR[1][0],earR[1][1]-2, earR[2][0]+2,earR[2][1]-2);
    g.fillStyle(COLORS.catBody, 1);
    g.fillTriangle(...earL[0],...earL[1],...earL[2]);
    g.fillTriangle(...earR[0],...earR[1],...earR[2]);
    g.fillStyle(COLORS.catNose, 1);
    g.fillTriangle(cx-22,cy-28, cx-12,cy-38, cx-12,cy-22);
    g.fillTriangle(cx+22,cy-28, cx+12,cy-38, cx+12,cy-22);

    // Eyes — white sclera
    g.fillStyle(0xFFFFFF, 1);
    g.fillCircle(cx-12, cy-8, 8);
    g.fillCircle(cx+12, cy-8, 8);
    // Iris (semi-dark purple)
    g.fillStyle(0x4A3860, 1);
    g.fillCircle(cx-12, cy-8, 5.5);
    g.fillCircle(cx+12, cy-8, 5.5);
    // Pupil
    g.fillStyle(0x1A1228, 1);
    g.fillCircle(cx-12, cy-8, 3.5);
    g.fillCircle(cx+12, cy-8, 3.5);
    // Catchlight
    g.fillStyle(0xFFFFFF, 1);
    g.fillCircle(cx-10, cy-10, 1.8);
    g.fillCircle(cx+14, cy-10, 1.8);

    // Nose
    g.fillStyle(COLORS.catNose, 1);
    g.fillTriangle(cx-5, cy-2, cx+5, cy-2, cx, cy+5);
    // Nose tip highlight
    g.fillStyle(0xFFD0DC, 0.6);
    g.fillCircle(cx, cy-1, 1.5);

    // Mouth
    g.lineStyle(2.5, 0x7A5A3A, 1);
    g.beginPath(); g.arc(cx-4, cy+8, 4.5, 0, Math.PI, false); g.strokePath();
    g.beginPath(); g.arc(cx+4, cy+8, 4.5, 0, Math.PI, false); g.strokePath();

    // Blush cheeks
    g.fillStyle(0xFFB6C9, 0.6);
    g.fillEllipse(cx-22, cy+4, 14, 8);
    g.fillEllipse(cx+22, cy+4, 14, 8);

    // Whiskers
    g.lineStyle(1.8, 0xAA9988, 0.55);
    g.beginPath(); g.moveTo(cx-30, cy-2); g.lineTo(cx-18, cy+1); g.strokePath();
    g.beginPath(); g.moveTo(cx-32, cy+6); g.lineTo(cx-18, cy+5); g.strokePath();
    g.beginPath(); g.moveTo(cx+30, cy-2); g.lineTo(cx+18, cy+1); g.strokePath();
    g.beginPath(); g.moveTo(cx+32, cy+6); g.lineTo(cx+18, cy+5); g.strokePath();

    g.generateTexture('cat', W, H);
    g.destroy();
  }

  _makeClouds() {
    const types = [
      { key:'cloud_normal', color:COLORS.cloudNormal },
      { key:'cloud_bouncy', color:COLORS.cloudBouncy },
      { key:'cloud_vanish', color:COLORS.cloudVanish },
    ];
    for (const t of types) {
      const g = this.add.graphics();
      const W = 92 * TEX, H = 36 * TEX;  // 184 × 72
      const cx = W / 2;                   //  92

      // Shadow
      g.fillStyle(0x000000, 0.08);
      g.fillEllipse(cx, H - 6, W * 0.82, 12);

      // Cloud outline (slightly larger, dark-ish)
      g.fillStyle(0xBBCCDD, 0.35);
      g.fillCircle(40, 42, 30); g.fillCircle(76, 28, 36);
      g.fillCircle(116, 28, 34); g.fillCircle(152, 42, 28);
      g.fillEllipse(cx, 50, W - 22, 38);

      // Cloud fill
      g.fillStyle(t.color, 1);
      g.fillCircle(40, 42, 28); g.fillCircle(76, 28, 34);
      g.fillCircle(116, 28, 32); g.fillCircle(152, 42, 26);
      g.fillEllipse(cx, 50, W - 26, 36);

      // Top highlights (makes it look 3D)
      g.fillStyle(0xFFFFFF, 0.55);
      g.fillEllipse(76, 18, 28, 8);
      g.fillEllipse(116, 18, 24, 8);
      g.fillEllipse(40, 30, 18, 6);

      // Bottom rim (soft shadow on cloud itself)
      g.fillStyle(0xCCDDEE, 0.2);
      g.fillEllipse(cx, 58, W - 30, 16);

      // Type-specific details
      if (t.key === 'cloud_bouncy') {
        // Flower icon
        g.fillStyle(0xFFD93D, 1); g.fillCircle(cx, 32, 5);
        g.fillStyle(0xFFFFFF, 1);
        for (let i=0;i<6;i++){const a=(i/6)*Math.PI*2;g.fillCircle(cx+Math.cos(a)*8,32+Math.sin(a)*8,4);}
        g.fillStyle(0xFFD93D, 1); g.fillCircle(cx, 32, 4);
        // Arrow up
        g.fillStyle(0xFF9ECD, 0.7);
        g.fillTriangle(cx, 6, cx-8, 18, cx+8, 18);
      } else if (t.key === 'cloud_vanish') {
        // Stars / sparkles
        g.fillStyle(0xFFFFFF, 0.9);
        const sp=(cx,cy,s)=>{
          for(let a=0;a<Math.PI*2;a+=Math.PI/2){
            g.fillTriangle(cx,cy-s,cx+s*.3,cy-s*.3,cx-s*.3,cy-s*.3);
            g.fillTriangle(cx,cy+s,cx+s*.3,cy+s*.3,cx-s*.3,cy+s*.3);
            g.fillTriangle(cx-s,cy,cx-s*.3,cy+s*.3,cx-s*.3,cy-s*.3);
            g.fillTriangle(cx+s,cy,cx+s*.3,cy+s*.3,cx+s*.3,cy-s*.3);
            break;
          }
        };
        sp(60,28,6); sp(124,36,5); sp(96,20,4);
        // Dashed outline hint (fading)
        g.lineStyle(2, 0xAADDFF, 0.5);
        g.beginPath(); g.arc(cx, 46, 78, 0.1, Math.PI*1.9, false); g.strokePath();
      }

      g.generateTexture(t.key, W, H);
      g.destroy();
    }
  }

  _makeHeart() {
    const g = this.add.graphics();
    const W = 22*TEX, H = 20*TEX;  // 44 × 40
    // Outline
    g.fillStyle(0xCC3355, 1);
    g.fillCircle(14, 15, 13); g.fillCircle(30, 15, 13);
    g.fillTriangle(2, 18, 42, 18, 22, H-2);
    // Fill
    g.fillStyle(COLORS.heart, 1);
    g.fillCircle(14, 14, 12); g.fillCircle(30, 14, 12);
    g.fillTriangle(3, 17, 41, 17, 22, H-3);
    // Highlight
    g.fillStyle(0xFFAABB, 0.6);
    g.fillEllipse(14, 9, 8, 5);
    g.fillStyle(0xFFFFFF, 0.4);
    g.fillEllipse(12, 8, 5, 3);
    g.generateTexture('heart', W, H);
    g.destroy();
  }

  _makeParticle() {
    const g = this.add.graphics();
    // Soft radial gradient look: outer → inner circles
    g.fillStyle(0xFFFFFF, 0.3); g.fillCircle(8, 8, 8);
    g.fillStyle(0xFFFFFF, 0.6); g.fillCircle(8, 8, 5);
    g.fillStyle(0xFFFFFF, 1);   g.fillCircle(8, 8, 3);
    g.generateTexture('particle', 16, 16);
    g.destroy();
  }

  _makeMuteBtns() {
    const S = 72;  // 36 * TEX
    // snd_on
    const g1 = this.add.graphics();
    g1.fillStyle(0xFFFFFF, 0.92); g1.fillRoundedRect(2, 2, S-4, S-4, 18);
    g1.fillStyle(0x7A6B8A, 1);
    g1.fillTriangle(10,24, 10,44, 30,44); g1.fillRect(27,24, 8,20);
    g1.lineStyle(4, 0x7A6B8A, 1);
    g1.beginPath(); g1.arc(40,34,10,-0.8,0.8); g1.strokePath();
    g1.beginPath(); g1.arc(40,34,18,-0.9,0.9); g1.strokePath();
    g1.generateTexture('snd_on', S, S); g1.destroy();

    // snd_off
    const g2 = this.add.graphics();
    g2.fillStyle(0xFFFFFF, 0.92); g2.fillRoundedRect(2, 2, S-4, S-4, 18);
    g2.fillStyle(0xCCBBCC, 1);
    g2.fillTriangle(10,24, 10,44, 30,44); g2.fillRect(27,24, 8,20);
    g2.lineStyle(4, 0xCC6677, 1);
    g2.beginPath(); g2.moveTo(42,24); g2.lineTo(60,44); g2.strokePath();
    g2.beginPath(); g2.moveTo(60,24); g2.lineTo(42,44); g2.strokePath();
    g2.generateTexture('snd_off', S, S); g2.destroy();
  }
}

// ====================================================================
// Menu Scene
// ====================================================================
class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }

  create() {
    this._drawSky();
    this._bgClouds();

    const title = this.add.text(GAME_W/2, 140, 'Cloud Hop', {
      fontFamily:'system-ui', fontSize:'54px', fontStyle:'bold', color:'#5A4A6B',
    }).setOrigin(0.5);
    title.setShadow(0, 6, 'rgba(255,180,215,0.55)', 10, false, true);

    this.add.text(GAME_W/2,188,'กระโดดบนเมฆไปให้สูงที่สุด',{fontFamily:'system-ui',fontSize:'15px',color:'#7A6B8A'}).setOrigin(0.5);

    // Cat — 2× texture → scale 0.5 = logical 56×52
    const cat = this.add.image(GAME_W/2, 300, 'cat').setScale(1/TEX);
    this.tweens.add({targets:cat,y:290,duration:900,ease:'Sine.inOut',yoyo:true,repeat:-1});
    for(let i=0;i<4;i++){
      const s=this.add.text(GAME_W/2+Phaser.Math.Between(-50,50),300+Phaser.Math.Between(-30,30),'✦',{fontSize:'16px',color:'#FFD93D'});
      this.tweens.add({targets:s,alpha:0.2,scale:0.5,duration:700+i*200,ease:'Sine.inOut',yoyo:true,repeat:-1});
    }

    const best = parseInt(localStorage.getItem('cloudhop_best')||'0',10);
    this.add.text(GAME_W/2,380,`★ Best: ${best} m`,{fontFamily:'system-ui',fontSize:'18px',color:'#FF6B8E',fontStyle:'bold'}).setOrigin(0.5);

    // Play button
    const btn = this.add.graphics();
    btn.fillStyle(0xFF6B8E,1); btn.fillRoundedRect(GAME_W/2-110,430,220,64,32);
    btn.fillStyle(0xFFFFFF,0.25); btn.fillRoundedRect(GAME_W/2-100,438,200,16,8);
    const btnText = this.add.text(GAME_W/2,462,'▶  PLAY',{fontFamily:'system-ui',fontSize:'26px',fontStyle:'bold',color:'#FFFFFF'}).setOrigin(0.5);

    const hit = this.add.zone(GAME_W/2,462,220,64).setInteractive({useHandCursor:true});
    hit.on('pointerdown',()=>{
      audio.resume();
      if(!audio.bgmPlaying) audio.startBGM(110);
      this.cameras.main.fadeOut(220,245,220,235);
      this.time.delayedCall(220,()=>this.scene.start('Game'));
    });
    hit.on('pointerover',()=>btnText.setScale(1.06));
    hit.on('pointerout', ()=>btnText.setScale(1));

    this.add.text(GAME_W/2,540,'← →  หรือ แตะซ้าย/ขวา เพื่อเคลื่อนที่',{fontFamily:'system-ui',fontSize:'13px',color:'#8A7AA0'}).setOrigin(0.5);
    this.add.text(GAME_W/2,560,'แมวจะกระโดดเองเมื่อแตะเมฆ',{fontFamily:'system-ui',fontSize:'13px',color:'#8A7AA0'}).setOrigin(0.5);

    // Cloud legend — 2× texture scale 0.5 → logical 92×36, then halved again for legend = 0.25
    this.add.image(80,  605,'cloud_normal').setScale(0.5/TEX);
    this.add.image(GAME_W/2,605,'cloud_bouncy').setScale(0.5/TEX);
    this.add.image(GAME_W-80,605,'cloud_vanish').setScale(0.5/TEX);
    const lStyle={fontFamily:'system-ui',fontSize:'11px',color:'#7A6B8A'};
    this.add.text(80,622,'ปกติ',lStyle).setOrigin(0.5);
    this.add.text(GAME_W/2,622,'เด้ง ×2',lStyle).setOrigin(0.5);
    this.add.text(GAME_W-80,622,'หายวับ',lStyle).setOrigin(0.5);

    // Mute button — 2× texture → scale 0.5*0.85
    this.muteBtn = this.add.image(GAME_W-28,28,audio.muted?'snd_off':'snd_on')
      .setInteractive({useHandCursor:true}).setScale(0.85/TEX);
    this.muteBtn.on('pointerdown',()=>{
      audio.resume(); audio.setMuted(!audio.muted);
      this.muteBtn.setTexture(audio.muted?'snd_off':'snd_on');
    });

    this.cameras.main.fadeIn(300,245,220,235);
  }

  _drawSky() {
    const g = this.add.graphics();
    this._grad(g, ZONE_DATA[0].top, ZONE_DATA[0].bot);
  }
  _grad(g, top, bot) {
    g.clear();
    const steps = 64;
    for(let i=0;i<steps;i++){
      const t=i/(steps-1);
      const r=Math.round(Phaser.Math.Linear(top[0],bot[0],t));
      const gv=Math.round(Phaser.Math.Linear(top[1],bot[1],t));
      const b=Math.round(Phaser.Math.Linear(top[2],bot[2],t));
      g.fillStyle((r<<16)|(gv<<8)|b,1);
      g.fillRect(0,(GAME_H/steps)*i,GAME_W,GAME_H/steps+1);
    }
  }
  _bgClouds() {
    for(let i=0;i<5;i++){
      // bg clouds: 2× texture, use scale in range (0.25..0.5) = logical (0.5..1.0)
      const s = Phaser.Math.FloatBetween(0.25, 0.5) / TEX;
      const c=this.add.image(Phaser.Math.Between(0,GAME_W),Phaser.Math.Between(20,GAME_H-100),'cloud_normal').setAlpha(0.45).setScale(s);
      this.tweens.add({targets:c,x:c.x+Phaser.Math.Between(-30,30),duration:Phaser.Math.Between(4000,7000),ease:'Sine.inOut',yoyo:true,repeat:-1});
    }
  }
}

// ====================================================================
// Game Scene
// ====================================================================
class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  create() {
    this.score=0; this.lives=3; this.highestY=0;
    this.gameOver=false; this.invincible=false;
    this.currentZoneIdx=-1; this.bgTransitioning=false;
    this.decoObjects=[];

    audio.resume();

    this.bgGfx     = this.add.graphics().setScrollFactor(0).setDepth(-20);
    this.bgOverlay = this.add.graphics().setScrollFactor(0).setDepth(-19).setAlpha(0);
    this.decoLayer = this.add.container(0,0).setScrollFactor(0).setDepth(-18);

    this._grad(this.bgGfx, ZONE_DATA[0].top, ZONE_DATA[0].bot);
    this.currentZoneIdx = 0;
    this._deco(0);

    // Clouds
    this.clouds = this.physics.add.staticGroup();
    this.spawnCloud(GAME_W/2, GAME_H-60, 'normal');
    let y = GAME_H-140;
    while(y>-200){ this.spawnRandomCloud(y); y-=Phaser.Math.Between(70,95); }

    // Cat — 2× texture, setScale(0.5) → logical 56×52
    this.cat = this.physics.add.sprite(GAME_W/2, GAME_H-120, 'cat');
    this.cat.setScale(1/TEX);
    this.cat.setCollideWorldBounds(false);
    // Body size in world-pixels (unchanged from pre-2× era)
    this.cat.body.setSize(36, 38).setOffset(10, 10);
    this.cat.setBounce(0);
    this.cat.body.checkCollision.up=false;
    this.cat.body.checkCollision.left=false;
    this.cat.body.checkCollision.right=false;
    this.physics.add.overlap(this.cat, this.clouds, this.onCloudOverlap, null, this);

    // Input
    this.cursors = this.input.keyboard.createCursorKeys();
    this.touchDir = 0;
    this.input.on('pointerdown',(p)=>{ if(p.x>GAME_W-56&&p.y<56)return; this.touchDir=p.x<GAME_W/2?-1:1; });
    this.input.on('pointerup',()=>{this.touchDir=0;});
    this.input.on('pointerupoutside',()=>{this.touchDir=0;});

    this.cat.setVelocityY(-520);

    // HUD
    this.hud = this.add.container(0,0).setScrollFactor(0).setDepth(1000);
    const scoreBg = this.add.graphics();
    scoreBg.fillStyle(0xFFFFFF,0.88); scoreBg.fillRoundedRect(10,10,130,40,14);
    this.hud.add(scoreBg);
    this.scoreText=this.add.text(20,18,'0 m',{fontFamily:'system-ui',fontSize:'22px',fontStyle:'bold',color:'#5A4A6B'});
    this.hud.add(this.scoreText);

    // Hearts — 2× texture, scale 0.5 → logical 22×20
    this.hearts=[];
    for(let i=0;i<3;i++){
      const h=this.add.image(GAME_W-22-i*28, 30, 'heart').setScale(1/TEX);
      this.hud.add(h); this.hearts.push(h);
    }

    this.zoneText=this.add.text(GAME_W/2,30,'🌿 Meadow',{fontFamily:'system-ui',fontSize:'14px',color:'#7A6B8A',fontStyle:'bold'}).setOrigin(0.5);
    this.hud.add(this.zoneText);

    // Mute button
    this.muteBtn=this.add.image(GAME_W-28,28,audio.muted?'snd_off':'snd_on')
      .setInteractive({useHandCursor:true}).setScale(0.85/TEX).setScrollFactor(0).setDepth(1001);
    this.muteBtn.on('pointerdown',()=>{audio.setMuted(!audio.muted);this.muteBtn.setTexture(audio.muted?'snd_off':'snd_on');});

    this.cameras.main.fadeIn(250,245,220,235);
  }

  // ---- BG gradient ----
  _grad(gfx, top, bot) {
    gfx.clear();
    const steps = 64;
    for(let i=0;i<steps;i++){
      const t=i/(steps-1);
      const r=Math.round(Phaser.Math.Linear(top[0],bot[0],t));
      const gv=Math.round(Phaser.Math.Linear(top[1],bot[1],t));
      const b=Math.round(Phaser.Math.Linear(top[2],bot[2],t));
      gfx.fillStyle((r<<16)|(gv<<8)|b,1);
      gfx.fillRect(0,(GAME_H/steps)*i,GAME_W,GAME_H/steps+1);
    }
  }

  _transitionBG(toIdx) {
    if(this.bgTransitioning||toIdx===this.currentZoneIdx) return;
    this.bgTransitioning=true;
    this._grad(this.bgOverlay, ZONE_DATA[toIdx].top, ZONE_DATA[toIdx].bot);
    this.bgOverlay.setAlpha(0);
    this.tweens.add({
      targets:this.bgOverlay, alpha:1, duration:1600, ease:'Sine.inOut',
      onComplete:()=>{
        this._grad(this.bgGfx, ZONE_DATA[toIdx].top, ZONE_DATA[toIdx].bot);
        this.bgOverlay.setAlpha(0);
        this.currentZoneIdx=toIdx;
        this.bgTransitioning=false;
        this._deco(toIdx);
      },
    });
  }

  _deco(zoneIdx) {
    this.decoLayer.removeAll(true);
    this.decoObjects=[];
    const deco=ZONE_DATA[zoneIdx].deco;

    if(deco==='meadow'){
      const g=this.add.graphics();
      g.fillStyle(0x7BC47B,0.18); g.fillEllipse(80,GAME_H-40,240,80); g.fillEllipse(320,GAME_H-30,200,60);
      g.fillStyle(0xA8DBA8,0.12); g.fillEllipse(200,GAME_H-20,320,60);
      this.decoLayer.add(g);
    }
    if(deco==='sky'){
      const g=this.add.graphics();
      g.fillStyle(0xFFE066,0.18); g.fillCircle(GAME_W-60,100,58);
      g.fillStyle(0xFFD700,0.3);  g.fillCircle(GAME_W-60,100,36);
      this.decoLayer.add(g);
      this.tweens.add({targets:g,angle:360,duration:20000,repeat:-1});
    }
    if(deco==='wind'){
      for(let i=0;i<8;i++){
        const g=this.add.graphics();
        const cy=60+i*76; const len=Phaser.Math.Between(60,140);
        const x0=Phaser.Math.Between(0,GAME_W-len);
        g.lineStyle(2,0xFFFFFF,0.22); g.beginPath(); g.moveTo(x0,cy); g.lineTo(x0+len,cy); g.strokePath();
        g.lineStyle(1,0xCCDDFF,0.15); g.beginPath(); g.moveTo(x0+10,cy+7); g.lineTo(x0+len-10,cy+7); g.strokePath();
        this.decoLayer.add(g);
        this.tweens.add({targets:g,x:Phaser.Math.Between(-40,40),duration:Phaser.Math.Between(2500,4000),ease:'Sine.inOut',yoyo:true,repeat:-1});
      }
    }
    if(deco==='candy'){
      const shapes=['♥','★','✿','♦'];
      const colors=['#FFB6D9','#FFD93D','#FF9ECD','#FFB0FF'];
      for(let i=0;i<10;i++){
        const sh=this.add.text(Phaser.Math.Between(20,GAME_W-20),Phaser.Math.Between(30,GAME_H-60),shapes[i%4],{fontSize:`${Phaser.Math.Between(12,22)}px`,color:colors[i%4]}).setAlpha(0.38);
        this.decoLayer.add(sh);
        this.tweens.add({targets:sh,y:sh.y-Phaser.Math.Between(12,28),alpha:0.12,duration:Phaser.Math.Between(2000,3500),ease:'Sine.inOut',yoyo:true,repeat:-1,delay:i*200});
      }
    }
    if(deco==='stars'){
      const g=this.add.graphics();
      // moon
      g.fillStyle(0xFFEEAA,0.55); g.fillCircle(60,80,28);
      g.fillStyle(0x18103A,0.8);  g.fillCircle(76,76,26);
      // nebula glows
      g.fillStyle(0x8844CC,0.07); g.fillCircle(GAME_W*0.7,GAME_H*0.3,120);
      g.fillStyle(0x4422AA,0.05); g.fillCircle(GAME_W*0.3,GAME_H*0.6,90);
      this.decoLayer.add(g);
      // twinkling stars
      for(let i=0;i<32;i++){
        const star=this.add.graphics();
        const sx=Phaser.Math.Between(10,GAME_W-10), sy=Phaser.Math.Between(10,GAME_H-40);
        const sr=Phaser.Math.FloatBetween(1,3);
        star.fillStyle(0xFFFFFF,1); star.fillCircle(sx,sy,sr);
        this.decoLayer.add(star);
        this.tweens.add({targets:star,alpha:Phaser.Math.FloatBetween(0.08,0.35),duration:Phaser.Math.Between(500,2200),ease:'Sine.inOut',yoyo:true,repeat:-1,delay:Phaser.Math.Between(0,1500)});
      }
    }
  }

  // ---- Clouds ----
  spawnCloud(x, y, type) {
    const keyMap={normal:'cloud_normal',bouncy:'cloud_bouncy',vanish:'cloud_vanish'};
    const cloud=this.clouds.create(x,y,keyMap[type]);
    cloud.cloudType=type; cloud.used=false;
    // 2× texture → scale 0.5 = logical 92×36
    cloud.setScale(1/TEX);
    cloud.refreshBody();
    // Hitbox in world-pixels: 80×14, offset 6×8 (unchanged)
    cloud.body.setSize(80,14).setOffset(6,8);
    cloud.refreshBody();
    if(type==='vanish'){
      this.tweens.add({targets:cloud,alpha:0.75,duration:600,yoyo:true,repeat:-1});
    }
    return cloud;
  }

  spawnRandomCloud(y) {
    const x=Phaser.Math.Between(40,GAME_W-40);
    const meters=Math.max(0,Math.floor((GAME_H-120-this.highestY)/10));
    let type='normal'; const r=Math.random();
    if(meters<200){type=r<0.85?'normal':'bouncy';}
    else if(meters<500){if(r<0.65)type='normal';else if(r<0.85)type='bouncy';else type='vanish';}
    else{if(r<0.45)type='normal';else if(r<0.7)type='bouncy';else type='vanish';}
    this.spawnCloud(x,y,type);
  }

  onCloudOverlap(cat, cloud) {
    if(cloud.used) return;
    if(cat.body.velocity.y<=0) return;
    const catBottom=cat.body.y+cat.body.height;
    if(catBottom>cloud.body.y+14) return;

    let bounce=-560;
    if(cloud.cloudType==='bouncy') bounce=-900;
    cat.setVelocityY(bounce);

    // squash-stretch (compensate for the 0.5 base scale)
    const base=1/TEX;
    this.tweens.add({targets:cat,scaleX:base*1.28,scaleY:base*0.70,duration:60,yoyo:true,ease:'Back.out'});
    audio.playJump(cloud.cloudType);
    this.tweens.add({targets:cloud,scaleY:(1/TEX)*0.65,duration:80,yoyo:true,onComplete:()=>cloud.setScale(1/TEX),ease:'Sine.out'});
    this.spawnPuff(cloud.x,cloud.y+6);

    if(cloud.cloudType==='vanish'){
      cloud.used=true;
      this.tweens.add({targets:cloud,alpha:0,scaleX:(1/TEX)*0.7,scaleY:(1/TEX)*0.4,duration:350,onComplete:()=>cloud.destroy()});
    } else if(cloud.cloudType==='bouncy'){
      this.tweens.add({targets:cloud,angle:{from:-8,to:8},duration:120,yoyo:true});
    }
  }

  spawnPuff(x,y){
    for(let i=0;i<5;i++){
      const p=this.add.image(x+Phaser.Math.Between(-12,12),y,'particle').setTint(0xFFFFFF).setAlpha(0.8).setScale(Phaser.Math.FloatBetween(0.4,0.9));
      this.tweens.add({targets:p,y:p.y+Phaser.Math.Between(10,22),alpha:0,scale:0.1,duration:380,onComplete:()=>p.destroy()});
    }
  }

  update(){
    if(this.gameOver) return;

    const speed=240;
    let vx=0;
    if(this.cursors.left.isDown) vx=-speed;
    else if(this.cursors.right.isDown) vx=speed;
    else if(this.touchDir!==0) vx=this.touchDir*speed;
    this.cat.setVelocityX(vx);

    if(vx<0) this.cat.setFlipX(true);
    else if(vx>0) this.cat.setFlipX(false);
    if(this.cat.x<-20) this.cat.x=GAME_W+20;
    else if(this.cat.x>GAME_W+20) this.cat.x=-20;

    const followLine=GAME_H*0.4;
    if(this.cat.y<followLine+this.cameras.main.scrollY){
      this.cameras.main.scrollY-=(followLine+this.cameras.main.scrollY)-this.cat.y;
    }

    if(this.cat.y<this.highestY){
      this.highestY=this.cat.y;
      const meters=Math.floor((GAME_H-120-this.highestY)/10);
      if(meters>this.score){
        this.score=meters;
        this.scoreText.setText(`${this.score} m`);
        this._updateBPM();
      }
    }

    this._updateZone();
    this._recycleClouds();

    const fallLine=this.cameras.main.scrollY+GAME_H+80;
    if(this.cat.y>fallLine&&!this.invincible) this.loseLife();
  }

  _updateZone(){
    let newIdx=0;
    for(let i=ZONE_THRESHOLDS.length-1;i>=0;i--){if(this.score>=ZONE_THRESHOLDS[i]){newIdx=i;break;}}
    if(newIdx!==this.currentZoneIdx){
      this._transitionBG(newIdx);
      audio.playZoneUp();
      this.zoneText.setText(ZONE_DATA[newIdx].label);
      this.tweens.add({targets:this.zoneText,scale:1.35,duration:120,yoyo:true,ease:'Back.out'});
      this._updateBPM();
    }
  }

  _updateBPM(){
    const bpmMap=[110,115,120,126,130];
    audio.setBGMTempo(bpmMap[this.currentZoneIdx]||110);
  }

  _recycleClouds(){
    const camTop=this.cameras.main.scrollY, camBot=camTop+GAME_H;
    let highestCloudY=Infinity;
    this.clouds.getChildren().forEach((c)=>{
      if(c.y>camBot+60) c.destroy();
      else if(c.y<highestCloudY) highestCloudY=c.y;
    });
    while(highestCloudY>camTop-200){highestCloudY-=Phaser.Math.Between(70,100);this.spawnRandomCloud(highestCloudY);}
  }

  loseLife(){
    this.lives--;
    audio.playLoseLife();
    const lostHeart=this.hearts[this.lives];
    if(lostHeart) this.tweens.add({targets:lostHeart,alpha:0.2,scale:0.3,duration:220});
    this.cameras.main.shake(220,0.008);
    if(this.lives<=0){this.triggerGameOver();return;}

    this.invincible=true;
    const camTop=this.cameras.main.scrollY;
    let target=null, bestDy=Infinity;
    this.clouds.getChildren().forEach((c)=>{
      if(c.y>camTop+100&&c.y<camTop+GAME_H-80){
        const dy=Math.abs(c.y-(camTop+GAME_H*0.6));
        if(dy<bestDy){bestDy=dy;target=c;}
      }
    });
    if(!target) target=this.spawnCloud(GAME_W/2,camTop+GAME_H*0.6,'normal');
    this.cat.setPosition(target.x,target.y-30);
    this.cat.setVelocity(0,-520);
    this.tweens.add({targets:this.cat,alpha:0.3,duration:120,yoyo:true,repeat:5,
      onComplete:()=>{this.cat.setAlpha(1);this.invincible=false;}});
  }

  triggerGameOver(){
    this.gameOver=true;
    this.cat.setTint(0xCCCCCC);
    this.physics.world.pause();
    audio.stopBGM(); audio.playGameOver();
    const best=parseInt(localStorage.getItem('cloudhop_best')||'0',10);
    const isNewBest=this.score>best;
    if(isNewBest) localStorage.setItem('cloudhop_best',String(this.score));
    this.time.delayedCall(1200,()=>this.scene.start('GameOver',{score:this.score,best:Math.max(best,this.score),isNewBest}));
  }
}

// ====================================================================
// Game Over Scene
// ====================================================================
class GameOverScene extends Phaser.Scene {
  constructor(){ super('GameOver'); }
  init(d){ this.finalScore=d.score||0; this.bestScore=d.best||0; this.isNewBest=d.isNewBest||false; }

  create(){
    const g=this.add.graphics();
    g.fillStyle(0xF8D8E8,1); g.fillRect(0,0,GAME_W,GAME_H);
    g.fillStyle(0x5A4A6B,0.15); g.fillRect(0,0,GAME_W,GAME_H);

    const panel=this.add.graphics();
    panel.fillStyle(0xFFFFFF,0.96); panel.fillRoundedRect(40,140,GAME_W-80,360,24);
    panel.lineStyle(2,0xEED0E8,1); panel.strokeRoundedRect(40,140,GAME_W-80,360,24);

    this.add.text(GAME_W/2,180,'Game Over',{fontFamily:'system-ui',fontSize:'38px',fontStyle:'bold',color:'#5A4A6B'}).setOrigin(0.5);

    // Cat wobble — 2× texture
    const cat=this.add.image(GAME_W/2,250,'cat').setScale(1/TEX).setAngle(20);
    this.tweens.add({targets:cat,angle:-20,duration:700,yoyo:true,repeat:-1,ease:'Sine.inOut'});

    this.add.text(GAME_W/2,315,'Your Score',{fontFamily:'system-ui',fontSize:'15px',color:'#8A7AA0'}).setOrigin(0.5);
    const scoreDisp=this.add.text(GAME_W/2,348,`${this.finalScore} m`,{fontFamily:'system-ui',fontSize:'48px',fontStyle:'bold',color:'#FF6B8E'}).setOrigin(0.5).setScale(0.1);
    this.tweens.add({targets:scoreDisp,scale:1,duration:400,ease:'Back.out'});

    if(this.isNewBest){
      const star=this.add.text(GAME_W/2,405,'✨ NEW BEST! ✨',{fontFamily:'system-ui',fontSize:'20px',fontStyle:'bold',color:'#FFD93D'}).setOrigin(0.5);
      this.tweens.add({targets:star,scale:1.12,duration:500,yoyo:true,repeat:-1,ease:'Sine.inOut'});
      audio.playNewBest();
    } else {
      this.add.text(GAME_W/2,405,`★ Best:  ${this.bestScore} m`,{fontFamily:'system-ui',fontSize:'18px',fontStyle:'bold',color:'#7A6B8A'}).setOrigin(0.5);
    }

    const btnG=this.add.graphics();
    btnG.fillStyle(0xFF6B8E,1); btnG.fillRoundedRect(GAME_W/2-100,440,200,56,28);
    this.add.text(GAME_W/2,468,'↻  Retry',{fontFamily:'system-ui',fontSize:'22px',fontStyle:'bold',color:'#FFFFFF'}).setOrigin(0.5);
    this.add.zone(GAME_W/2,468,200,56).setInteractive({useHandCursor:true})
      .on('pointerdown',()=>{audio.startBGM(110);this.scene.start('Game');});

    this.add.text(GAME_W/2,540,'⌂ Home',{fontFamily:'system-ui',fontSize:'18px',color:'#7A6B8A'}).setOrigin(0.5)
      .setInteractive({useHandCursor:true})
      .on('pointerdown',()=>{audio.bgmPlaying=false;this.scene.start('Menu');});

    this.muteBtn=this.add.image(GAME_W-28,28,audio.muted?'snd_off':'snd_on').setInteractive({useHandCursor:true}).setScale(0.85/TEX);
    this.muteBtn.on('pointerdown',()=>{audio.setMuted(!audio.muted);this.muteBtn.setTexture(audio.muted?'snd_off':'snd_on');});
  }
}

// ====================================================================
// Config
// ====================================================================
const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_W,
  height: GAME_H,
  backgroundColor: '#F5DCEB',
  // Render at native screen pixel density → sharp on retina/HiDPI
  resolution: window.devicePixelRatio || 1,
  render: {
    antialias: true,
    roundPixels: false,   // off — we use TEX=2 upscaling instead
    pixelArt: false,
  },
  physics: {
    default: 'arcade',
    arcade: { gravity:{ y:900 }, debug:false },
  },
  scene: [BootScene, MenuScene, GameScene, GameOverScene],
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
};

new Phaser.Game(config);
