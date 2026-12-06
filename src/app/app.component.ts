import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface Song {id:number;title:string;artist:string;genre:string;durationSeconds:number;audioUrl:string}
interface Playlist {id:number;name:string;description:string;songs:Song[]}
@Component({
 selector:'app-root', standalone:true, imports:[CommonModule,FormsModule],
 template:`
 <header><div><h1>♫ Playlist Studio</h1><p>Gérez votre bibliothèque musicale</p></div><div class="player" *ngIf="player"><span class="pulse"></span><b>{{player.playing?'Lecture en cours':'Lecteur en pause'}}</b><span *ngIf="player.currentSong"> — {{player.currentSong.title}} · {{player.currentSong.artist}}</span><button (click)="playerAction('previous')">⏮</button><button (click)="playerAction(player.playing?'pause':'resume')">{{player.playing?'Ⅱ':'▶'}}</button><button (click)="playerAction('next')">⏭</button></div></header>
 <main>
  <section class="panel create"><h2>Nouvelle playlist</h2><div class="form"><input [(ngModel)]="newName" placeholder="Nom de la playlist"><input [(ngModel)]="newDescription" placeholder="Description"><button class="primary" (click)="createPlaylist()">Créer</button></div></section>
  <div class="layout">
   <section class="panel library"><div class="section-title"><h2>Mes playlists</h2><span>{{playlists.length}} playlist(s)</span></div>
    <button class="playlist" *ngFor="let p of playlists" [class.selected]="selected?.id===p.id" (click)="select(p)"><span class="cover">♫</span><span class="ptext"><b>{{p.name}}</b><small>{{p.songs.length}} morceau(x) · {{p.description}}</small></span><span class="arrow">›</span></button>
    <p *ngIf="!playlists.length" class="empty">Créez votre première playlist.</p>
   </section>
   <section class="panel detail" *ngIf="selected;else choose">
    <div class="section-title"><div><h2>{{selected.name}}</h2><p>{{selected.description}}</p></div><button class="danger" (click)="deletePlaylist()">Supprimer</button></div>
    <div class="toolbar"><button class="primary" (click)="play()">▶ Lire</button><button (click)="shuffle('RANDOM')">Mélange aléatoire</button><button (click)="shuffle('SMART')">Smart shuffle</button><button (click)="shuffle('GENRE_BALANCED')">Équilibrage genres</button><button (click)="export('json')">Export JSON</button><button (click)="export('m3u')">Export M3U</button></div>
    <h3>Contenu <span class="muted">({{selected.songs.length}})</span></h3>
    <div class="song" *ngFor="let s of selected.songs;let i=index"><span class="number">{{i+1}}</span><span class="songicon">♫</span><span class="songtext"><b>{{s.title}}</b><small>{{s.artist}} · {{s.genre}}</small></span><small>{{duration(s.durationSeconds)}}</small><button class="iconbtn" (click)="remove(s)">✕</button></div>
    <h3>Ajouter des morceaux</h3><div class="song catalog" *ngFor="let s of availableSongs()"><span class="songicon">♫</span><span class="songtext"><b>{{s.title}}</b><small>{{s.artist}} · {{s.genre}}</small></span><button class="add" (click)="add(s)">+ Ajouter</button></div>
    <h3>Suggestions pour vous</h3><button class="suggest" *ngFor="let s of recommendations" (click)="add(s)"><span>✦ {{s.title}} — {{s.artist}}</span><small>Ajouter</small></button>
   </section>
   <ng-template #choose><section class="panel detail empty-state"><div class="big-note">♫</div><h2>Sélectionnez une playlist</h2><p>Choisissez une playlist ou créez-en une nouvelle pour commencer.</p></section></ng-template>
  </div>
 </main>`,
})
export class AppComponent implements OnInit {
 private http=inject(HttpClient); private api='http://localhost:8080/api';
 playlists:Playlist[]=[]; songs:Song[]=[]; selected:Playlist|null=null; recommendations:Song[]=[];
 newName='';newDescription='';player:any=null;
 ngOnInit(){this.refresh();this.loadSongs();this.refreshPlayer();}
 refresh(){this.http.get<Playlist[]>(this.api+'/playlists').subscribe(x=>{this.playlists=x;if(this.selected)this.selected=x.find(p=>p.id===this.selected!.id)||null;});}
 loadSongs(){this.http.get<Song[]>(this.api+'/songs').subscribe(x=>this.songs=x);}
 refreshPlayer(){this.http.get<any>(this.api+'/player').subscribe(x=>this.player=x);}
 select(p:Playlist){this.selected=p;this.recommend();}
 createPlaylist(){if(!this.newName.trim())return;this.http.post<Playlist>(this.api+'/playlists',{name:this.newName,description:this.newDescription}).subscribe(p=>{this.newName='';this.newDescription='';this.refresh();this.selected=p;});}
 deletePlaylist(){if(!this.selected)return;this.http.delete(this.api+'/playlists/'+this.selected.id).subscribe(()=>{this.selected=null;this.refresh();});}
 add(s:Song){if(!this.selected)return;this.http.post<Playlist>(`${this.api}/playlists/${this.selected.id}/songs/${s.id}`,{}).subscribe(p=>{this.selected=p;this.refresh();this.recommend();});}
 remove(s:Song){if(!this.selected)return;this.http.delete<Playlist>(`${this.api}/playlists/${this.selected.id}/songs/${s.id}`).subscribe(p=>{this.selected=p;this.refresh();this.recommend();});}
 availableSongs(){const ids=new Set((this.selected?.songs||[]).map(s=>s.id));return this.songs.filter(s=>!ids.has(s.id));}
 shuffle(strategy:string){if(!this.selected)return;this.http.post<Playlist>(`${this.api}/playlists/${this.selected.id}/shuffle?strategy=${strategy}`,{}).subscribe(p=>{this.selected=p;this.refresh();});}
 recommend(){if(!this.selected)return;this.http.get<Song[]>(`${this.api}/playlists/${this.selected.id}/recommendations`).subscribe(x=>this.recommendations=x);}
 play(){if(!this.selected)return;this.http.post<any>(`${this.api}/player/play/${this.selected.id}`,{}).subscribe(x=>this.player=x);}
 playerAction(action:string){this.http.post<any>(`${this.api}/player/${action}`,{}).subscribe(x=>this.player=x);}
 export(format:string){if(!this.selected)return;this.http.get(`${this.api}/playlists/${this.selected.id}/export?format=${format}`,{responseType:'blob'}).subscribe(blob=>{const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`${this.selected?.name||'playlist'}.${format}`;a.click();URL.revokeObjectURL(url);});}
 duration(sec:number){return `${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`;}
}
