<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class SectorResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return array|\Illuminate\Contracts\Support\Arrayable|\JsonSerializable
     */
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'sectorCode' => $this->sectorCode,
            'company' => $this->company ? [
                'id' => $this->company->id ?? null,
                'nameEn' => $this->company->nameEn ?? null,
            ] : null,
            'name' => $this->name,
            // 'isFarm' => $this->isFarm,
            // 'isSalesPoint' => $this->isSalesPoint,
            'isFarm' => (int) $this->isFarm,
            'isSalesPoint' => (int) $this->isSalesPoint,
            'salesPointName' => $this->salesPointName,
            'feedDepotCost' => $this->feedDepotCost,
            'chicksDepotCost' => $this->chicksDepotCost,
            'sectorType' => $this->sectorType,
            'inchargeName' => $this->inchargeName,
            'inchargePhone' => $this->inchargePhone,
            'inchargeAddress' => $this->inchargeAddress,
            'storeType' => $this->storeType,
            'description' => $this->description,
            'status' => $this->status,
            'source' => $this->source,
        ];
    }
}