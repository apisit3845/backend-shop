// src/products/dto/create-product.dto.ts
import { IsNotEmpty, IsString, IsNumber, Min, IsOptional, Max, IsArray,} from 'class-validator';
import { Type } from 'class-transformer'; 

export class CreateProductDto {
    @IsNotEmpty()
    @IsString()
    name: string;

    @IsNotEmpty()
    @IsNumber()
    @Min(10)
    @Max(5000)
    @Type(() => Number) // แปลงจาก form-data (string) เป็น number 
    price: number;
    

    @IsOptional()
    @IsString()
    description?: string;

    @IsArray()
    @IsString({ each: true })
    colors: string[];

    

}
