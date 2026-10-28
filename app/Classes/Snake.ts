class Snake{
    pos:Array<coor>;
    dir:Direction;
    width:number;
    height:number
    constructor(w:number, h:number){
        this.pos=[{x:w/4, y:h/4}];
        this.dir=[1,0];
        this.width = w;
        this.height = h
    }
        
    getHeadPos():coor{
        return this.pos[0]
    }
    getLastDir():Direction{
        if(this.pos.length>1){
            const n = this.pos.length;
            if(this.pos[n-1].x == this.pos[n-2].x){
                if(this.pos[n-1].y > this.pos[n-2].y){
                    return [0,1];
                }
                else return [0,-1]
            }
            else{
                if(this.pos[n-1].x>this.pos[n-2].x){
                    return [-1,0]
                }
                else return [1,0]
            }
        }
        else return this.dir
    }

    move():void{
        if(this.pos.length<2){
            this.pos[0].x += this.dir[0]*10
            this.pos[0].y += this.dir[1]*10
        }
        else{
            const newPos = {
                x: this.pos[0].x + this.dir[0]*10,
                y: this.pos[0].y + this.dir[1]*10
            }
            this.pos.unshift(newPos);
            this.pos.pop()
        }
        
        
    }

    increaseSize():void{
        let d:Direction;
        if(this.pos.length>1){
            const n = this.pos.length;
            if(this.pos[n-1].x == this.pos[n-2].x){
                if(this.pos[n-1].y > this.pos[n-2].y) d = [0,1];
                else d = [0,-1]
            }
            else{
                if(this.pos[n-1].x>this.pos[n-2].x) d = [-1,0]
                else d = [1,0] 
            }
        }
        else d=this.dir
        this.pos.push({
            x:this.pos[this.pos.length-1].x-d[0],
            y:this.pos[this.pos.length-1].y-d[1]
        })
    }
    
    gameOver():boolean{
        const currentLoc = this.getHeadPos()
        if(currentLoc.x+10>this.width || currentLoc.x<0) return true;
        else if(currentLoc.y+10>this.height || currentLoc.y<0) return true;
        return identicalEle(this.pos)
    }
}
function identicalEle(arr: Array<coor>): boolean {
    const stringifiedArr = arr.map(c => `${c.x},${c.y}`);
    const s = new Set(stringifiedArr);
    return arr.length !== s.size;
}


export default Snake