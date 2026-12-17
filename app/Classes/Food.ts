import { CELL, type coor } from "@/types/commonTypes"

class Food{
    loc:coor;
    w:number
    h:number
    constructor( w:number, h:number){
        this.w = w;
        this.h=h
        this.loc = {x:0,y:0}
    }
    // Moves the food to a random free cell. Returns false if no cell is free.
    setNewPosition(isBlocked: (c:coor)=>boolean = ()=>false):boolean{
        const free:coor[] = []
        for(let x=0; x+CELL<=this.w; x+=CELL){
            for(let y=0; y+CELL<=this.h; y+=CELL){
                const c = {x, y}
                if(!isBlocked(c)) free.push(c)
            }
        }
        if(free.length === 0) return false
        this.loc = free[Math.floor(Math.random()*free.length)]
        return true
    }
}

export default Food
