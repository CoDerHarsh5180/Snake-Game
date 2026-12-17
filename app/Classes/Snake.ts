import { CELL, type coor, type Direction } from "@/types/commonTypes"

class Snake{
    pos:Array<coor>;
    dir:Direction;
    width:number;
    height:number
    // Segments still to be added; each one keeps the tail in place for one move
    private pendingGrowth = 0

    constructor(w:number, h:number){
        const startX = Math.floor(w/4/CELL)*CELL
        const startY = Math.floor(h/4/CELL)*CELL
        this.pos=[{x:startX, y:startY}];
        this.dir=[1,0];
        this.width = w;
        this.height = h
    }

    getHeadPos():coor{
        return this.pos[0]
    }

    move():void{
        const head = this.getHeadPos()
        this.pos.unshift({
            x: head.x + this.dir[0]*CELL,
            y: head.y + this.dir[1]*CELL
        })
        if(this.pendingGrowth > 0) this.pendingGrowth--
        else this.pos.pop()
    }

    // The snake grows by one segment on its next move
    increaseSize():void{
        this.pendingGrowth++
    }

    occupies(c:coor):boolean{
        return this.pos.some(p => p.x === c.x && p.y === c.y)
    }

    gameOver():boolean{
        const currentLoc = this.getHeadPos()
        if(currentLoc.x+CELL>this.width || currentLoc.x<0) return true;
        else if(currentLoc.y+CELL>this.height || currentLoc.y<0) return true;
        return identicalEle(this.pos)
    }
}
function identicalEle(arr: Array<coor>): boolean {
    const stringifiedArr = arr.map(c => `${c.x},${c.y}`);
    const s = new Set(stringifiedArr);
    return arr.length !== s.size;
}


export default Snake
