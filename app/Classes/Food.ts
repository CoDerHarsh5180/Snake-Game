class Food{
    loc:coor;
    w:number
    h:number
    constructor( w:number, h:number){
        this.w = w;
        this.h=h
        this.loc = {x:0,y:0}
    }
    setNewPosition():void{
        const newX = Math.floor(Math.random()*((this.w-10)/10+0.5))*10
        const newY = Math.floor(Math.random()*((this.h-10)/10+0.5))*10
        this.loc = {x:newX, y:newY}
    }
}

export default Food
    