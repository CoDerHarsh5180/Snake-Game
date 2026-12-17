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
        this.placeFood()
    }
    // Puts the food on a cell the snake isn't covering
    placeFood():void{
        this.food.setNewPosition(c => this.player.occupies(c))
    }
    IncrementScore():void{
        const head = this.player.getHeadPos()
        if(head.x === this.food.loc.x && head.y === this.food.loc.y){
            this.score++;
            this.player.increaseSize()
            this.placeFood()
        }
    }
}
export default Board
