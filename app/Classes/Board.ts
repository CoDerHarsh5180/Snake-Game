import Food from "./Food"
import Snake from "./Snake"
class Board{
    score:number
    player:Snake
    food:Food
    constructor(w:number, h:number){
        this.score=0
        this.player = new Snake(w, h);
        this.food = new Food(w, h)
    }
    IncrementScore():void{
        if(this.player.getHeadPos().x === this.food.loc.x && this.player.getHeadPos().y === this.food.loc.y){
            this.score++;
            this.food.setNewPosition()
            this.player.increaseSize()
        }
    }
}
export default Board