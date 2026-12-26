import type {ScheduledPurchase} from './assistant-types';
export type GogoReward='explorer'|'planner'|'star';
export type GogoOutfit='theme'|'classic'|GogoReward;
export type GogoMood='wave'|'celebrate'|'think'|'discover';
export type GogoState={outfit:GogoOutfit;unlocked:GogoReward[];motion:boolean};
export type GogoAchievement={id:GogoReward;label:string;description:string;target:number;current:number;achieved:boolean};
export type GogoMessage={mood:GogoMood;message:string;action:'list'|'benefits'|'savings'};
export const gogoCore:{
 clean:(value:unknown)=>GogoState;
 achievements:(input:{saved:string[];schedule:ScheduledPurchase[];goal:number|null})=>GogoAchievement[];
 reconcile:(state:unknown,achievements:GogoAchievement[])=>GogoState;
 choose:(state:unknown,outfit:GogoOutfit)=>GogoState;
 message:(input:{pending:number;opportunities:number;goal:number|null;actual:number})=>GogoMessage;
}=require('./gogo-core');
